import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathValue } from "../path-tree/pathValue";
import type { IModelPiece } from "./IModelPiece";
import type { ModelIssues } from "./ModelIssues";

interface ISource {
  readonly group: readonly IModelPiece[];
  readonly features: ReadonlyMap<string | number, IModelPiece>;
}

/**
 * Replace entries in the publication array after measuring the original pieces.
 * The source pieces and their form digests remain intact for assemblyKey.
 */
export function applyModelDrawings(
  drawings: readonly IAutoMovieModelDrawing[],
  parts: IAutoMovieModelPart[],
  sources: IPathTree<string, ISource>,
  path: (node: object) => readonly (string | number)[],
  issues: ModelIssues,
): void {
  const indices: Map<IAutoMovieModelPart, number> = new Map(parts.map((part, index) => [part, index]));
  const meshes: Map<IAutoMovieModelDrawing.IForm, IAutoMovieMesh> = new Map();
  for (const drawing of drawings) {
    const at = path(drawing);
    const { part, form } = drawing;
    const names: readonly string[] = typeof part === "string" ? [part] : part.path;
    const feature = typeof part === "string" ? undefined : part.feature;
    const source = pathValue(sources, names);
    const target = source && (feature === undefined || (feature === 0 && source.group.length === 1)
      ? source.group.length === 1 ? source.group[0] : undefined
      : source.features.get(feature));
    const label: string = JSON.stringify(part);
    if (!target) {
      const ambiguous: boolean = feature === undefined && (source?.group.length ?? 0) > 1;
      issues.tell("model.drawing", ambiguous ? "unsupported" : "reference", [...at, "part"],
        ambiguous ? "Select one rigid feature of this part." : "No such part or feature to draw.", label,
        issues.blocked.get(names[0]!));
      continue;
    }
    const index: number = indices.get(target.part)!;
    if (parts[index] !== target.part) {
      issues.tell("model.drawing", "duplicate", [...at, "part"], "Choose one drawing per piece.", label);
      continue;
    }
    const { geometry } = target.part;
    if (geometry.type === "mesh" && (geometry.mesh.skin || geometry.mesh.targets?.length || geometry.mesh.contact)) {
      issues.tell("model.drawing", "unsupported", [...at, "part"], "A rigid drawing cannot replace a deforming mesh.", label);
      continue;
    }
    const mesh = meshes.get(form) ?? issues.attempt("model.drawing", [...at, "form"], () => modelDrawingMesh(form));
    if (mesh) {
      meshes.set(form, mesh);
      parts[index] = { ...target.part, geometry: { type: "mesh", mesh } };
    }
  }
}
