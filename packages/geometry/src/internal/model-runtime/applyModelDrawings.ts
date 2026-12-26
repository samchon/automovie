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
    const source: ISource | undefined = pathValue(sources, names);
    let targets: readonly IModelPiece[] | undefined = source?.group;
    if (feature !== undefined && (feature !== 0 || targets?.length !== 1)) {
      const selected: IModelPiece | undefined = source?.features.get(feature);
      targets = selected ? [selected] : undefined;
    }
    const label: string = JSON.stringify(part);
    const ambiguous: boolean = form.type !== "truncate" && (targets?.length ?? 0) > 1;
    if (!targets?.length || ambiguous) {
      issues.tell("model.drawing", ambiguous ? "unsupported" : "reference", [...at, "part"],
        ambiguous ? "Select one rigid feature of this part." : "No such part or feature to draw.", label,
        issues.blocked.get(names[0]!));
      continue;
    }
    // A single statement replaces all of its pieces together. A cut depends
    // on each original hull, so it cannot reuse a mesh keyed by the form alone.
    const replacements: IAutoMovieModelPart[] = [];
    for (const { part, form: original } of targets) {
      if (parts[indices.get(part)!] !== part) {
        issues.tell("model.drawing", "duplicate", [...at, "part"], "Choose one drawing per piece.", label);
        break;
      }
      const { geometry } = part;
      if (geometry.type === "mesh" && (geometry.mesh.skin || geometry.mesh.targets?.length || geometry.mesh.contact)) {
        issues.tell("model.drawing", "unsupported", [...at, "part"], "A rigid drawing cannot replace a deforming mesh.", label);
        break;
      }
      if (form.type === "truncate" && !original.cell) {
        issues.tell("model.drawing", "unsupported", [...at, "part"], "Select a rigid convex cell to truncate.", label);
        break;
      }
      const mesh = meshes.get(form) ?? issues.attempt("model.drawing", [...at, "form"], () =>
        modelDrawingMesh(form, original.cell?.hull));
      if (!mesh) break;
      if (form.type !== "truncate") meshes.set(form, mesh);
      replacements.push({ ...part, geometry: { type: "mesh", mesh } });
    }
    if (replacements.length === targets.length)
      for (let i = 0; i < targets.length; ++i)
        parts[indices.get(targets[i]!.part)!] = replacements[i]!;
  }
}
