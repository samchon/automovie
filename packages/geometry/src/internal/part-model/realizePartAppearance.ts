import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartAppearanceOptions } from "../../model/IAutoMovieGeometryPartAppearanceOptions";
import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IFinishCell } from "../drawing-finish/IFinishCell";
import { measureFinishCell } from "../drawing-finish/measureFinishCell";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelResult } from "../model-runtime/modelResult";
import { modelSurface } from "../model-runtime/modelSurface";
import { compose } from "../rigid-transforms/transform/compose";
import { drawPartForm } from "./drawPartForm";
import { realizePartSeam } from "./realizePartSeam";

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
    const parts: IAutoMovieModelPart[] = compiled.scene.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => ({ ...part }),
    );
    if (parts.length === 0)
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
      let id: string = "undrawn";
      while (materials.some((m) => m.id === id)) id = `#${id}`;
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
    const effectiveDetailByKey: Map<string, "low" | "high"> = new Map();

    // Step 1: Realize per-occurrence High replacement drawings where requested.
    for (const occ of compiled.occurrences) {
      const occKey: string = JSON.stringify(occ.path);
      const effectiveDetail: "low" | "high" =
        options?.detailByOccurrence &&
        Object.hasOwn(options.detailByOccurrence, occKey)
          ? options.detailByOccurrence[occKey]!
          : (options?.detail ?? occ.detail);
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
            (): IAutoMovieMesh => modelDrawingMesh(drawingForm, cell.hull),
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

      const drawingPath: readonly (string | number)[] = [...occ.sourcePath, "drawing"];
      const mesh: IAutoMovieMesh | undefined = issues.attempt(
        "model.drawing",
        drawingPath,
        (): IAutoMovieMesh => {
          if (drawingForm.type === "finish") {
            const invRest = invertFrame(occ.restFrame);
            const pieces = occ.partIds
              .map((partId: string): number | undefined => indexByPartId.get(partId))
              .filter((idx): idx is number => idx !== undefined)
              .map((idx: number) => {
                const part: IAutoMovieModelPart = parts[idx]!;
                return {
                  geometry: part.geometry,
                  transform: part.transform ? compose(invRest, part.transform) : null,
                };
              });
            const cell: IFinishCell = measureFinishCell(pieces);
            return modelSurface({ form: drawingForm, cell });
          }
          return issues.take(
            (options?.drawingOf ?? drawPartForm)(drawingForm),
            drawingPath,
          );
        },
      );
      if (!mesh) continue;

      const primaryIdx: number | undefined = indexByPartId.get(occ.partIds[0]!);
      if (primaryIdx !== undefined) {
        parts[primaryIdx] = {
          ...parts[primaryIdx]!,
          transform: occ.restFrame,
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
    const claimedStrips: Map<string, [number, number][]> = new Map();
    for (const seam of compiled.seams) {
      const detailA: "low" | "high" =
        seam.a !== null
          ? (effectiveDetailByKey.get(JSON.stringify(seam.a.occurrence)) ??
            options?.detail ??
            seam.a.detail)
          : "low";
      const detailB: "low" | "high" =
        seam.b !== null
          ? (effectiveDetailByKey.get(JSON.stringify(seam.b.occurrence)) ??
            options?.detail ??
            seam.b.detail)
          : "low";

      const realized = realizePartSeam(
        seam,
        detailA,
        detailB,
        claimedStrips,
        issues,
      );
      if (realized.status !== "realized") continue;

      const idxA: number | undefined =
        seam.a !== null && seam.a.partIds.length > 0
          ? indexByPartId.get(seam.a.partIds[0]!)
          : undefined;
      const idxB: number | undefined =
        seam.b !== null && seam.b.partIds.length > 0
          ? indexByPartId.get(seam.b.partIds[0]!)
          : undefined;
      if (idxA !== undefined) {
        parts[idxA] = {
          ...parts[idxA]!,
          transform: seam.a!.restFrame,
          geometry: { type: "mesh", mesh: realized.meshA },
        };
      }
      if (idxB !== undefined) {
        parts[idxB] = {
          ...parts[idxB]!,
          transform: seam.b!.restFrame,
          geometry: { type: "mesh", mesh: realized.meshB },
        };
      }
    }

    return {
      ...compiled.scene,
      parts,
      materials,
    };
  });
}
