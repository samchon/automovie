import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { freezeData } from "./freezeData";

/**
 * Freeze the drawings of parts and the hulls of their solids, and tell which of them every reader can hold.
 *
 * Each number of a drawing is visited, so whoever keeps the parts asks this once. A drawing with
 * a typed array cannot be frozen and is not among the answer. The flat form and the edges of a hull
 * are not computed for this.
 */
export function freezeDrawings({ parts, cells, solids }: {
  readonly parts: readonly IAutoMovieModelPart[];
  readonly cells?: IAutoMovieCompiledModel["cells"];
  readonly solids?: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>>;
}): ReadonlySet<object> {
  const frozen: Set<object> = new Set();
  function draw(geometry: IAutoMovieModelPart["geometry"]): boolean {
    if (frozen.has(geometry)) return true;
    if (!freezeData(geometry)) return false;
    frozen.add(geometry);
    if (geometry.type === "mesh") frozen.add(geometry.mesh);
    return true;
  }
  function enclose(
    hull: IAutoMoviePhysicalHullFaces.IHull,
    points: object,
  ): void {
    if (frozen.has(hull)) return;
    for (const part of [hull.faces, hull.vertices, hull.centre, points]) {
      freezeData(part);
      frozen.add(part);
    }
    frozen.add(Object.freeze(hull));
  }

  for (const { geometry } of parts) draw(geometry);
  for (const cell of cells?.values() ?? []) {
    enclose(cell.hull, cell.points);
    if (!draw(cell.geometry)) continue;
    for (const part of [cell.centroid, cell.unit, cell.inertiaRotation])
      freezeData(part);
    frozen.add(Object.freeze(cell));
  }
  for (const shapes of Object.values(solids ?? {}))
    for (const shape of shapes)
      if (shape.kind === "hull" && shape.hull)
        enclose(shape.hull, shape.points);
  return frozen;
}
