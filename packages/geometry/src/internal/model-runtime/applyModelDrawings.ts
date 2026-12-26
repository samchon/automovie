import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathValue } from "../path-tree/pathValue";
import type { IModelPiece } from "./IModelPiece";
import type { ModelIssues } from "./ModelIssues";
import { invertFrame } from "./invertFrame";

interface ISource {
  readonly group: readonly IModelPiece[];
  readonly features: ReadonlyMap<string | number, IModelPiece>;
}

/**
 * Replace entries in the publication array after measuring the original pieces.
 *
 * Check the target, then the cut fraction, in declaration order. A conflicting
 * selection is one fault even if several of its cells were already drawn.
 *
 * Any form but a cut, on a part of several cells, is the surface of the whole part. Its
 * first cell carries it, and the others stay as clear pieces with their solids.
 */
export function applyModelDrawings(
  drawings: readonly IAutoMovieModelDrawing[],
  parts: IAutoMovieModelPart[],
  sources: IPathTree<string, ISource>,
  path: (node: object) => readonly (string | number)[],
  issues: ModelIssues,
  { link, undrawn }: {
    /** The joint that carries a piece. */
    readonly link: (id: string) => string | undefined;
    /** Id of the clear material of the cells that a drawing of their whole part hides. */
    readonly undrawn: () => string;
  },
): void {
  const indices: Map<IAutoMovieModelPart, number> = new Map(parts.map(
    (part: IAutoMovieModelPart, index: number): [IAutoMovieModelPart, number] => [part, index],
  ));
  const meshes: Map<IAutoMovieModelDrawing.IForm, IAutoMovieMesh> = new Map();
  for (const drawing of drawings) {
    const at: readonly (string | number)[] = path(drawing);
    const { part, form }: IAutoMovieModelDrawing = drawing;
    const names: readonly string[] = typeof part === "string" ? [part] : part.path;
    const feature: string | number | undefined = typeof part === "string" ? undefined : part.feature;
    const source: ISource | undefined = pathValue(sources, names);
    let targets: readonly IModelPiece[] | undefined = source?.group;
    if (feature !== undefined && (feature !== 0 || targets?.length !== 1)) {
      const selected: IModelPiece | undefined = source?.features.get(feature);
      targets = selected ? [selected] : undefined;
    }
    const whole: boolean = form.type !== "truncate" && (targets?.length ?? 0) > 1;
    // One surface cannot follow cells that move or break away from each other.
    const apart: boolean = whole && targets!.some(({ part: { id }, form: { loose } }): boolean =>
      loose === true || link(id) !== link(targets![0]!.part.id));
    const before: number = issues.errors.length;
    if (!targets?.length || apart)
      issues.tell("model.drawing", apart ? "unsupported" : "reference", [...at, "part"],
        apart ? "Select one rigid feature of this part." : "No such part or feature to draw.", JSON.stringify(part),
        issues.blocked.get(names[0]!));
    else {
      let duplicate: boolean = false;
      let deforming: boolean = false;
      let missingCell: boolean = false;
      for (const target of targets) {
        duplicate ||= parts[indices.get(target.part)!] !== target.part;
        const { geometry }: IAutoMovieModelPart = target.part;
        if (geometry.type === "mesh" && (geometry.mesh.skin || geometry.mesh.targets?.length || geometry.mesh.contact))
          deforming = true;
        else if (form.type === "truncate" && !target.form.cell) missingCell = true;
      }
      if (duplicate)
        issues.tell("model.drawing", "duplicate", [...at, "part"], "Choose one drawing per piece.", JSON.stringify(part));
      if (deforming)
        issues.tell("model.drawing", "unsupported", [...at, "part"],
          "A rigid drawing cannot replace a deforming mesh.", JSON.stringify(part));
      if (missingCell)
        issues.tell("model.drawing", "unsupported", [...at, "part"],
          "Select a rigid convex cell to truncate.", JSON.stringify(part));
    }
    if (form.type === "truncate" && (form.share <= 0 || form.share >= 0.5))
      issues.tell("model.drawing", "range", [...at, "form", "share"],
        "The fraction removed at each end must be positive and less than half an edge.", form.share);
    if (!targets || issues.errors.length !== before) continue;

    // A cut depends on the original hull. Only other forms can share the
    // same mesh across pieces. Publish all replacements together.
    const replacements: IAutoMovieModelPart[] = [];
    for (const { part, form: original } of targets) {
      if (whole && replacements.length) {
        replacements.push({ ...part, material: undrawn() });
        continue;
      }
      const known: IAutoMovieMesh | undefined = form.type === "truncate" ? undefined : meshes.get(form);
      const mesh: IAutoMovieMesh | undefined = known ??
        issues.attempt("model.drawing", [...at, "form"], (): IAutoMovieMesh =>
          modelDrawingMesh(form, form.type === "truncate" ? original.cell!.hull : undefined));
      if (!mesh) break;
      if (!known && form.type !== "truncate") meshes.set(form, mesh);
      // The first cell carries the surface of the whole part from the part's frame.
      replacements.push({ ...part, geometry: { type: "mesh", mesh: whole
        ? transformMesh(mesh, invertFrame(original.frame)) : mesh } });
    }
    if (replacements.length === targets.length)
      for (let i: number = 0; i < targets.length; ++i)
        parts[indices.get(targets[i]!.part)!] = replacements[i]!;
  }
}
