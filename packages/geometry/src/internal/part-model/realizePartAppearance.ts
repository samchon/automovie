import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieModelShapeTube,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartAppearanceOptions } from "../../model/IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IFinishCell } from "../drawing-finish/IFinishCell";
import { measureFinishCell } from "../drawing-finish/measureFinishCell";
import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelResult } from "../model-runtime/modelResult";
import { drawSurface } from "../model-runtime/modelSurface";
import { compose } from "../rigid-transforms/transform/compose";
import type { IProvenSeam } from "./IProvenSeam";
import { drawPartForm } from "./drawPartForm";
import { drawPartSeams } from "./drawPartSeams";
import { prepareFormIdentity } from "./prepareFormIdentity";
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
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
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
    const finishes = new Map<number, IAutoMovieMesh>();

    // Step 1: Realize per-occurrence High replacement drawings where requested.
    for (const occ of compiled.occurrences) {
      const occKey: string | undefined =
        detailByOccurrence !== undefined || hasSeams
          ? JSON.stringify(occ.path)
          : undefined;
      const effectiveDetail: "low" | "high" =
        detailByOccurrence !== undefined &&
        occKey !== undefined &&
        Object.hasOwn(detailByOccurrence, occKey)
          ? detailByOccurrence[occKey]!
          : (defaultDetail ?? occ.detail);
      if (effectiveDetailByKey !== undefined && occKey !== undefined)
        effectiveDetailByKey.set(occKey, effectiveDetail);

      if (effectiveDetail !== "high") continue;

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
      const mesh: IAutoMovieMesh | undefined = issues.attempt(
        "model.drawing",
        drawingPath,
        (): IAutoMovieMesh => {
          if (drawingForm.type === "finish") {
            const measured: IFinishCell = strut
              ? strutFinishCell(strut, occ.strutWall, occ.scale)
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
                  transform: part.transform ? compose(invRest, part.transform) : null,
                });
              }
              return measureFinishCell(pieces, occ.shape);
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
            const key: number = identify([drawingForm, cell]);
            let mesh = finishes.get(key);
            if (!mesh) {
              // The local attempt already owns the occurrence's drawing path.
              mesh = drawSurface({ form: drawingForm, cell }, issues);
              finishes.set(key, mesh);
            }
            return occ.mirror ? transformMesh(mesh, { scale: { x, y, z } }) : mesh;
          }
          const key = identify(drawingForm);
          let built = drawings.get(key);
          if (!built) {
            built = (options?.drawingOf ?? drawPartForm)(drawingForm);
            drawings.set(key, built);
          }
          const baseMesh = issues.take(built, drawingPath);
          const [mx, my, mz] = occ.mirror ?? [1, 1, 1];
          const sc: number = occ.scale ?? 1;
          const sx: number = mx * sc;
          const sy: number = my * sc;
          const sz: number = mz * sc;
          if (sx !== 1 || sy !== 1 || sz !== 1) {
            return transformMesh(baseMesh, {
              scale: { x: sx, y: sy, z: sz },
            });
          }
          return baseMesh;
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
      // Multi-cell physical parts keep their hidden cells clear so display draws one continuous replacement mesh.
      for (let i: number = 1; i < occ.partIds.length; ++i) {
        const extraIdx: number | undefined = indexByPartId.get(occ.partIds[i]!);
        if (extraIdx !== undefined) {
          parts[extraIdx] = {
            ...parts[extraIdx]!,
            material: ensureClearMaterial(),
          };
        }
      }
    }

    // Step 2: Realize optional G0/G1 visual seams between two High ends on one rigid link.
    if (hasSeams) {
      const claimedStrips: Map<string, [number, number][]> = new Map();
      const detailOf = (end: IAutoMovieGeometryPartCompiled.IBoundary | null): "low" | "high" =>
        end === null
          ? "low"
          : (effectiveDetailByKey?.get(JSON.stringify(end.occurrence)) ?? defaultDetail ?? end.detail);
      const proven: readonly IProvenSeam[] = compiled.seams.flatMap(
        (seam) => provePartSeam(seam, detailOf(seam.a), detailOf(seam.b), claimedStrips, issues) ?? [],
      );
      for (const { boundary: { partIds, restFrame }, mesh } of drawPartSeams(proven, issues)) {
        const index: number | undefined = indexByPartId.get(partIds[0]!);
        if (index !== undefined)
          parts[index] = { ...parts[index]!, transform: restFrame, geometry: { type: "mesh", mesh } };
      }
    }

    return {
      ...compiled.scene,
      parts,
      materials,
    };
  });
}

/** Read the centered support without rotating or scanning the convex sectors of a tube. */
function strutFinishCell(
  part: IAutoMovieModelPart,
  tube: IAutoMovieModelShapeTube | undefined,
  factor: number = 1,
): IFinishCell {
  if (!tube)
    return measureFinishCell([{ geometry: part.geometry, transform: null }]);
  const shape: IAutoMovieModelShapeTube = factor === 1 ? tube : {
    type: "tube",
    stations: tube.stations.map(({ y, outer, inner }) => ({
      y: y * factor,
      outer: outer * factor,
      inner: (inner ?? 0) * factor,
    })),
  };
  const [from, to] = shape.stations;
  const radius: number = Math.max(from!.outer, to!.outer);
  return {
    shape,
    middle: { x: 0, y: 0, z: 0 },
    half: { x: radius, y: to!.y, z: radius },
  };
}
