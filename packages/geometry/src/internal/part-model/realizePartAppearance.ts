import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieModelShapeTube,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartAppearanceOptions } from "../../model/IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IFinishCell } from "../drawing-finish/IFinishCell";
import { measureFinishCell } from "../drawing-finish/measureFinishCell";
import { findingSegments } from "../family/findingSegments";
import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelAttempt } from "../model-runtime/modelAttempt";
import { modelResult } from "../model-runtime/modelResult";
import { drawSurface } from "../model-runtime/drawSurface";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { scale } from "../vectors/vector3/scale";
import type { IProvenSeam } from "./IProvenSeam";
import { drawPartForm } from "./drawPartForm";
import { drawPartSeams } from "./drawPartSeams";
import { partDrawingScale } from "./partDrawingScale";
import { prepareFormIdentity } from "./prepareFormIdentity";
import { prepareLoftAxes } from "./prepareLoftAxes";
import { provePartSeam } from "./provePartSeam";

/**
 * Produce the display `IAutoMovieModel` of a compiled part-model honoring per-occurrence
 * detail intent (`"low"` vs `"high"`) and optional planar G0/G1 visual seam requests.
 *
 * Physical layout, sites, poses, mass tensors and collision solids on `compiled` are never
 * mutated or recomputed. Any failed replacement drawing or unproved seam retains the
 * original drawing alongside deterministic findings.
 */
export function realizePartAppearance(
  compiled: IAutoMovieGeometryPartCompiled,
  options?: IAutoMovieGeometryPartAppearanceOptions,
): IAutoMovieResult<
  IAutoMovieModel,
  IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
  IAutoMovieModel | null
> {
  return modelResult("model.drawing", (issues: ModelIssues): IAutoMovieModel => {
    const detailByOccurrence = options?.detailByOccurrence;
    const defaultDetail: "low" | "high" | undefined = options?.detail;
    const hasBrokenSeam: boolean = compiled.seams.some(
      (seam) => seam.a === null || seam.b === null,
    );
    let anyHigh: boolean = false;
    for (const occ of compiled.occurrences) {
      const effectiveDetail: "low" | "high" =
        detailByOccurrence !== undefined
          ? (() => {
              const occKey: string = JSON.stringify(occ.path);
              return Object.hasOwn(detailByOccurrence, occKey)
                ? detailByOccurrence[occKey]!
                : (defaultDetail ?? occ.detail);
            })()
          : (defaultDetail ?? occ.detail);
      if (effectiveDetail === "high") {
        anyHigh = true;
        break;
      }
    }
    if (!anyHigh && !hasBrokenSeam) {
      if (
        compiled.scene.parts.length === 0 &&
        !compiled.absentCourse &&
        !options?.allowEmpty
      )
        issues.tell(
          "model.drawing",
          "missing",
          ["root"],
          `No part of the model "${compiled.id}" is drawn.`,
          compiled.id,
        );
      return compiled.scene;
    }

    const parts: IAutoMovieModelPart[] = compiled.scene.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => ({ ...part }),
    );
    if (parts.length === 0 && !compiled.absentCourse && !options?.allowEmpty)
      issues.tell(
        "model.drawing",
        "missing",
        ["root"],
        `No part of the model "${compiled.id}" is drawn.`,
        compiled.id,
      );
    const materials: IAutoMovieMaterial[] = [...compiled.scene.materials];
    let clearMaterialId: string | undefined;
    const ensureClearMaterial = (): string => {
      if (clearMaterialId !== undefined) return clearMaterialId;
      const taken: ReadonlySet<string> = new Set(materials.map((material) => material.id));
      let id: string = "undrawn";
      while (taken.has(id)) id = `#${id}`;
      clearMaterialId = id;
      materials.push({
        id,
        name: "undrawn",
        baseColor: { r: 0, g: 0, b: 0, a: 0, hex: null },
        metallic: 0,
        roughness: 1,
        emissive: null,
        opacity: 0,
        baseColorTexture: null,
      });
      return id;
    };

    const indexByPartId: Map<string, number> = new Map(
      parts.map((part, index): [string, number] => [part.id, index]),
    );
    const hasSeams: boolean = compiled.seams.length > 0;
    const effectiveDetailByKey: Map<string, "low" | "high"> | undefined =
      hasSeams ? new Map() : undefined;
    const identify = prepareFormIdentity();
    // Keep the relative result so every hit still rebases its findings.
    const drawings = new Map<number, ReturnType<typeof drawPartForm>>();
    // A finish can follow the generating outline as well as the measured box.
    // Share only successful drawings, so failures retain their occurrence paths.
    const finishes = new Map<number | string, IAutoMovieMesh>();
    const finishForms = new Map<object, number>();
    const finishFormId = (form: object): number => {
      let id: number | undefined = finishForms.get(form);
      if (id === undefined) {
        id = finishForms.size;
        finishForms.set(form, id);
      }
      return id;
    };
    // Occurrences alike in drawing, reflection and scale share one placed mesh.
    const placements: Map<IAutoMovieMesh, Map<string, IAutoMovieMesh>> = new Map();
    function place(
      mesh: IAutoMovieMesh,
      owner: Parameters<typeof partDrawingScale>[0],
    ): IAutoMovieMesh {
      if (owner.mirror === undefined && owner.scale === undefined) return mesh;
      const size: IAutoMovieVector3 = partDrawingScale(owner);
      const key: string = `${size.x},${size.y},${size.z}`;
      let shared: Map<string, IAutoMovieMesh> | undefined = placements.get(mesh);
      if (shared === undefined) {
        shared = new Map();
        placements.set(mesh, shared);
      }
      let placed: IAutoMovieMesh | undefined = shared.get(key);
      if (placed === undefined) {
        placed = transformMesh(mesh, { scale: size });
        shared.set(key, placed);
      }
      return placed;
    }
    /** Multi-cell physical parts keep their hidden cells clear so display draws one continuous replacement mesh. */
    function hideExtras(partIds: readonly string[]): void {
      for (let i: number = 1; i < partIds.length; ++i) {
        const extraIdx: number | undefined = indexByPartId.get(partIds[i]!);
        if (extraIdx !== undefined) {
          parts[extraIdx] = {
            ...parts[extraIdx]!,
            material: ensureClearMaterial(),
          };
        }
      }
    }

    const details: readonly ("low" | "high")[] = compiled.occurrences.map(
      (occ): "low" | "high" => {
        const occKey: string | undefined =
          detailByOccurrence !== undefined || hasSeams
            ? JSON.stringify(occ.path)
            : undefined;
        const effective: "low" | "high" =
          detailByOccurrence !== undefined &&
          occKey !== undefined &&
          Object.hasOwn(detailByOccurrence, occKey)
            ? detailByOccurrence[occKey]!
            : (defaultDetail ?? occ.detail);
        if (effectiveDetailByKey !== undefined && occKey !== undefined)
          effectiveDetailByKey.set(occKey, effective);
        return effective;
      },
    );

    // The G0/G1 visual seams between two High ends on one rigid link are drawn first, since a
    // part they join needs no drawing of its own. Their findings are told after the drawings'.
    const axisOf = prepareLoftAxes(identify);
    const joined: ReturnType<typeof modelResult<ReturnType<typeof drawPartSeams>>> | undefined = !hasSeams
      ? undefined
      : modelResult("model.drawing", (seamIssues: ModelIssues): ReturnType<typeof drawPartSeams> => {
      const claimedStrips: Map<string, [number, number][]> = new Map();
      const detailOf = (end: IAutoMovieGeometryPartCompiled.IBoundary | null): "low" | "high" =>
        end === null
          ? "low"
          : (effectiveDetailByKey?.get(JSON.stringify(end.occurrence)) ?? defaultDetail ?? end.detail);
      const proven: readonly IProvenSeam[] = compiled.seams.flatMap(
        (seam) =>
          provePartSeam(seam, detailOf(seam.a), detailOf(seam.b), claimedStrips, seamIssues, axisOf) ?? [],
      );
      return drawPartSeams(proven, seamIssues, axisOf);
    });
    const joinedByIndex: Map<number, IAutoMovieGeometryPartCompiled.IBoundary> = new Map();
    for (const { boundary } of joined?.value ?? []) {
      const index: number | undefined = indexByPartId.get(boundary.partIds[0]!);
      if (index !== undefined) joinedByIndex.set(index, boundary);
    }

    // Step 1: Realize per-occurrence High replacement drawings where requested.
    for (const [order, occ] of compiled.occurrences.entries()) {
      if (details[order] !== "high") continue;

      if (occ.drawingForm === null) {
        if (occ.requiresDrawing) {
          issues.tell(
            "model.drawing",
            "reference",
            occ.sourcePath,
            `High detail requested on "${occ.path.join("/")}" with declared boundaries, but no replacement drawing was supplied. Retaining base surface.`,
            occ.path.at(-1) ?? null,
          );
        } else if (occ.partIds.length > 0 && !occ.imported) {
          issues.warn(
            "model.drawing",
            "missing",
            occ.sourcePath,
            `High detail requested on "${occ.path.join("/")}", but no replacement drawing was supplied. Retaining base surface.`,
            occ.path.join("/"),
            "Supply a `drawing` on this leaf, or request `low` detail.",
          );
        }
        continue;
      }

      if (occ.deforming) {
        issues.tell(
          "model.drawing",
          "unsupported",
          occ.sourcePath,
          `A rigid High replacement drawing cannot replace a deforming mesh on "${occ.path.join("/")}".`,
          occ.path.at(-1) ?? null,
        );
        continue;
      }

      if (occ.partIds.length === 0) continue;

      const drawingForm = occ.drawingForm;
      if (drawingForm.type === "truncate") {
        if (drawingForm.share <= 0 || drawingForm.share >= 0.5) {
          issues.tell(
            "model.drawing",
            "range",
            [...occ.sourcePath, "drawing", "share"],
            "The fraction removed at each end must be positive and less than half an edge.",
            drawingForm.share,
          );
          continue;
        }
        const replacements: { readonly index: number; readonly part: IAutoMovieModelPart }[] = [];
        let ok: boolean = true;
        for (const partId of occ.partIds) {
          const idx: number | undefined = indexByPartId.get(partId);
          if (idx === undefined) continue;
          const cell = compiled.model.cells.get(partId);
          if (!cell) {
            issues.tell(
              "model.drawing",
              "unsupported",
              [...occ.sourcePath, "drawing"],
              "Select a rigid convex cell to truncate.",
              partId,
            );
            ok = false;
            break;
          }
          const truncated: IAutoMovieMesh | undefined = issues.attempt(
            "model.drawing",
            [...occ.sourcePath, "drawing"],
            (): IAutoMovieMesh => {
              const key = identify([drawingForm, cell.hull]);
              let mesh = finishes.get(key);
              if (!mesh) {
                mesh = modelDrawingMesh(drawingForm, cell.hull);
                finishes.set(key, mesh);
              }
              return mesh;
            },
          );
          if (!truncated) {
            ok = false;
            break;
          }
          replacements.push({
            index: idx,
            part: {
              ...parts[idx]!,
              geometry: { type: "mesh", mesh: truncated },
            },
          });
        }
        if (ok) {
          for (const { index, part } of replacements) parts[index] = part;
        }
        continue;
      }

      const primaryIdx: number | undefined = indexByPartId.get(occ.partIds[0]!);
      // A strut's physical pieces already share its adjusted midpoint and section axes.
      const strut = occ.shape?.type === "strut" && primaryIdx !== undefined
        ? parts[primaryIdx] : undefined;
      const drawingPath: readonly (string | number)[] = [...occ.sourcePath, "drawing"];
      // A joined part takes the seam's mesh of the same loft. What its own drawing would
      // warn of is what the axis of that loft warns of, so only those warnings are read.
      const boundary: IAutoMovieGeometryPartCompiled.IBoundary | undefined =
        primaryIdx === undefined ? undefined : joinedByIndex.get(primaryIdx);
      if (
        boundary !== undefined &&
        drawingForm.type === "loft" &&
        identify(boundary.boundary.profile) === identify(drawingForm)
      ) {
        const { warnings } = axisOf(boundary.boundary.profile);
        if (warnings)
          issues.take(
            modelAttempt("model.drawing", (local: ModelIssues): boolean => {
              for (const warning of warnings)
                local.warn("model.drawing", "range", findingSegments(warning.path), warning.reason,
                  typeof warning.value === "number" ? warning.value : null, warning.fix);
              return true;
            }),
            drawingPath,
          );
        hideExtras(occ.partIds);
        continue;
      }
      const mesh: IAutoMovieMesh | undefined = issues.attempt(
        "model.drawing",
        drawingPath,
        (): IAutoMovieMesh => {
          const factor: number = occ.scale ?? 1;
          if (drawingForm.type === "finish") {
            // The metres of a finish grow with the part, so its cell is read at the stated size.
            const measured: IFinishCell = strut
              ? strutFinishCell(strut, occ.strutWall, factor)
              : measureLeaf();
            function measureLeaf(): IFinishCell {
              const invRest = invertFrame(occ.restFrame);
              const pieces = [];
              for (const partId of occ.partIds) {
                const index = indexByPartId.get(partId);
                if (index === undefined) continue;
                const part = parts[index]!;
                pieces.push({
                  geometry: part.geometry,
                  transform: atStatedSize(
                    part.transform ? compose(invRest, part.transform) : identity(), factor,
                  ),
                });
              }
              const { shape } = occ;
              return measureFinishCell(
                pieces, shape, shape?.type === "extrusion" ? shape.wall?.thickness : undefined,
              );
            }
            // The envelope is already reflected, the declared finish is
            // still in its authored frame. Reflect the whole drawing once.
            const [x, y, z] = occ.mirror ?? [1, 1, 1];
            const cell: IFinishCell = !occ.mirror ? measured : {
              ...measured,
              middle: {
                x: x * measured.middle.x, y: y * measured.middle.y, z: z * measured.middle.z,
              },
            };
            // A finish declaration may carry accessor fields; key its form by identity so
            // only the drawing itself reads its bodies.
            const key: string = `${finishFormId(drawingForm)}:${identify(cell)}`;
            let mesh = finishes.get(key);
            if (!mesh) {
              // The local attempt already owns the occurrence's drawing path.
              mesh = drawSurface({ form: drawingForm, cell }, issues);
              finishes.set(key, mesh);
            }
            return place(mesh, occ);
          }
          const key = identify(drawingForm);
          let built = drawings.get(key);
          if (!built) {
            built = (options?.drawingOf ?? drawPartForm)(drawingForm);
            drawings.set(key, built);
          }
          return place(issues.take(built, drawingPath), occ);
        },
      );
      if (!mesh) continue;

      if (primaryIdx !== undefined) {
        parts[primaryIdx] = {
          ...parts[primaryIdx]!,
          transform: strut?.transform ?? occ.restFrame,
          geometry: { type: "mesh", mesh },
        };
      }
      hideExtras(occ.partIds);
    }

    // Step 2: The joined parts take the meshes of their seams.
    if (joined !== undefined)
      for (const { boundary, mesh } of issues.take(joined)) {
        const index: number | undefined = indexByPartId.get(boundary.partIds[0]!);
        if (index !== undefined)
          parts[index] = {
            ...parts[index]!,
            transform: boundary.restFrame,
            geometry: { type: "mesh", mesh: place(mesh, boundary) },
          };
      }

    return {
      ...compiled.scene,
      parts,
      materials,
    };
  });
}

/** Take a piece of a scaled part back to the size at which the part is stated. */
function atStatedSize(
  { translation, rotation, scale: size }: IAutoMovieTransform,
  factor: number,
): IAutoMovieTransform {
  return {
    translation: scale(translation, 1 / factor),
    rotation,
    scale: scale(size, 1 / factor),
  };
}

/** Read the centered support without rotating or scanning the convex sectors of a tube. */
function strutFinishCell(
  part: IAutoMovieModelPart,
  tube: IAutoMovieModelShapeTube | undefined,
  factor: number,
): IFinishCell {
  if (!tube)
    return measureFinishCell([{
      geometry: part.geometry, transform: atStatedSize(identity(), factor),
    }]);
  const [from, to] = tube.stations;
  const radius: number = Math.max(from!.outer, to!.outer);
  return {
    shape: tube,
    middle: { x: 0, y: 0, z: 0 },
    half: { x: radius, y: to!.y, z: radius },
  };
}
