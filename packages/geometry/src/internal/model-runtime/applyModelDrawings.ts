import type {
  IAutoMovieMesh,
  IAutoMovieModelDrawing,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IFinishCell } from "../drawing-finish/IFinishCell";
import { measureFinishCell } from "../drawing-finish/measureFinishCell";
import { readsPartShape } from "../drawing-finish/readsPartShape";
import { transformMesh } from "../mesh-building/transformMesh";
import { modelDrawingMesh } from "../model-form/modelDrawingMesh";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathValue } from "../path-tree/pathValue";
import type { IModelPiece } from "./IModelPiece";
import { ModelIssues } from "./ModelIssues";
import { invertFrame } from "./invertFrame";
import { drawSurface } from "./drawSurface";
import type { modelSurface } from "./modelSurface";

/**
 * Replace entries in the publication array after measuring the original pieces.
 *
 * Check the target, then the cut fraction, in declaration order. A conflicting
 * selection is one fault even if several of its cells were already drawn.
 *
 * Any form but a cut, on a part of several cells, is the surface of the whole part. Its
 * first cell carries it, and the others stay as clear pieces with their solids. Where the
 * cells move or break apart, every cell carries a finish of its own size.
 */
export function applyModelDrawings(
  drawings: readonly IAutoMovieModelDrawing[],
  parts: IAutoMovieModelPart[],
  sources: IPathTree<string, ISource>,
  path: (node: object) => readonly (string | number)[],
  issues: ModelIssues,
  { link, undrawn, surface: readSurface }: {
    /** Read a drawing by its content, with findings at its own occurrence. */
    readonly surface?: typeof modelSurface;
    /** The joint that carries a piece. */
    readonly link: (id: string) => string | undefined;
    /** Id of the clear material of the cells that a drawing of their whole part hides. */
    readonly undrawn: () => string;
  },
): void {
  const indices: Map<IAutoMovieModelPart, number> = new Map(
    parts.map(
      (
        part: IAutoMovieModelPart,
        index: number,
      ): [IAutoMovieModelPart, number] => [
        part,
        index,
      ],
    ),
  );
  type Surface = ReturnType<typeof modelSurface>;
  function localSurface(input: Parameters<typeof modelSurface>[0]): Surface {
    const local = new ModelIssues();
    const value = drawSurface(input, local);
    return { success: true, value, ...(local.warnings.length && { warnings: local.warnings }) };
  }
  const surface = readSurface ?? localSurface;
  /** One surface for each form, and for each size of a part that a finish follows. */
  const meshes = new Map<IAutoMovieModelDrawing["form"], Map<string, Surface>>();
  function shared(
    form: IAutoMovieModelDrawing["form"],
    cell: string,
    at: readonly (string | number)[],
    draw: () => Surface,
  ): IAutoMovieMesh {
    let drawn = meshes.get(form);
    if (!drawn) meshes.set(form, (drawn = new Map()));
    let result = drawn.get(cell);
    if (!result) drawn.set(cell, (result = draw()));
    return issues.take(result, [...at, "form"]);
  }
  for (const drawing of drawings) {
    const at: readonly (string | number)[] = path(drawing);
    const { part, form }: IAutoMovieModelDrawing = drawing;
    const names: readonly string[] = typeof part === "string"
      ? [part]
      : part.path;
    const feature: string | number | undefined = typeof part === "string"
      ? undefined
      : part.feature;
    const source: ISource | undefined = pathValue(sources, names);
    let targets: readonly IModelPiece[] | undefined = source?.group;
    if (feature !== undefined && (feature !== 0 || targets?.length !== 1)) {
      const selected: IModelPiece | undefined = source?.features.get(feature);
      targets = selected ? [selected] : undefined;
    }
    const several: boolean = form.type !== "truncate" &&
      (targets?.length ??
      0) > 1;
    // One surface cannot follow cells that move or break away from each other. A finish
    // takes the size of what it covers, so each of them has its own.
    const apart: boolean = several && targets!.some((
      { part: { id }, form: { loose } },
    ): boolean =>
      loose === true || link(id) !== link(targets![0]!.part.id));
    const whole: boolean = several && !apart;
    const refused: boolean = apart && form.type !== "finish";
    const before: number = issues.errors.length;
    if (!targets?.length || refused)
      issues.tell("model.drawing", refused ? "unsupported" : "reference", [...at, "part"],
        refused ? "Select one rigid feature of this part, or draw a finish, which every cell takes in its own size."
          : "No such part or feature to draw.", JSON.stringify(part),
        issues.blocked.get(names[0]!));
    else {
      let duplicate: boolean = false;
      let deforming: boolean = false;
      let missingCell: boolean = false;
      for (const target of targets) {
        duplicate ||= parts[indices.get(target.part)!] !== target.part;
        const { geometry }: IAutoMovieModelPart = target.part;
        if (
          geometry.type === "mesh" &&
          (geometry.mesh.skin ||
          geometry.mesh.targets?.length ||
          geometry.mesh.contact)
        )
          deforming = true;
        else if (form.type === "truncate" && !target.form.cell)
          missingCell = true;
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
    for (const { element, wall, part, form: original } of targets) {
      if (whole && replacements.length) {
        replacements.push({ ...part, material: undrawn() });
        continue;
      }
      const mesh: IAutoMovieMesh | undefined = issues.attempt(
        "model.drawing",
        [...at, "form"],
        (): IAutoMovieMesh => {
          if (form.type === "truncate")
            return modelDrawingMesh(form, original.cell!.hull);
          if (form.type !== "finish")
            return shared(form, "", at, () => surface({ form }));
          const all: boolean = !apart && targets!.length === source!.group.length;
          const cell: IFinishCell = measureFinishCell(
            whole
              ? targets!.map((target) => ({
                  geometry: target.form.geometry,
                  transform: target.form.frame,
                }))
              : [{ geometry: original.geometry, transform: null }],
            all ? element.shape : undefined,
            all ? wall : undefined,
          );
          const { half, middle } = cell;
          const support: IFinishCell = readsPartShape(form)
            ? cell
            : { half, middle };
          const key: string = JSON.stringify(support, (_key, value: unknown) =>
            Object.is(value, -0) ? "-0" : value,
          );
          return shared(form, key, at, () =>
            surface({ form, cell: support }),
          );
        },
      );
      if (!mesh) break;
      // The first cell carries the surface of the whole part from the part's frame.
      replacements.push({
        ...part,
        geometry: {
          type: "mesh",
          mesh: whole ? transformMesh(mesh, invertFrame(original.frame)) : mesh,
        },
      });
    }
    if (replacements.length === targets.length)
      for (let i: number = 0; i < targets.length; ++i)
        parts[indices.get(targets[i]!.part)!] = replacements[i]!;
  }
}

interface ISource {
  readonly group: readonly IModelPiece[];
  readonly features: ReadonlyMap<string | number, IModelPiece>;
}
