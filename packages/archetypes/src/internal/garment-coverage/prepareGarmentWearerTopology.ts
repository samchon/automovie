import { AutoMovieCoreMath } from "@automovie/core";
import type { IAutoMovieMeshPhysicalVertices } from "@automovie/interface";

import type { IGarmentWearerTopology } from "./IGarmentWearerTopology";

/**
 * Index wearer triangles by physical point.
 *
 * Without a seam table every render vertex is its own point. With one, Core
 * resolves only the declared vertices, as the wearer contract requires; an
 * undeclared vertex stays distinct even where it touches another. Points are
 * numbered in order of their lowest render vertex. A triangle with two corners
 * on one point collapses and joins no fan.
 *
 * @throws For positions of a partial vertex, a seam table of another length, a
 *   blank or unsafe seam source, a reference outside the sources, aliases Core
 *   refuses, or a triangle corner outside the vertices.
 */
export function prepareGarmentWearerTopology(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  physicalVertices: IAutoMovieMeshPhysicalVertices | undefined,
): IGarmentWearerTopology {
  if (positions.length % 3 !== 0)
    throw new Error("Wearer positions need three coordinates each.");
  if (indices.length % 3 !== 0)
    throw new Error("Wearer triangles need three corners each.");
  const vertices: number = positions.length / 3;
  const physical: Int32Array = new Int32Array(vertices);
  const rows: number[] = [];
  if (physicalVertices === undefined)
    for (let vertex: number = 0; vertex < vertices; ++vertex) {
      physical[vertex] = vertex;
      rows.push(vertex);
    }
  else {
    const { sources, vertices: references }: IAutoMovieMeshPhysicalVertices = physicalVertices;
    if (references.length !== vertices)
      throw new Error("Wearer seams need one reference per vertex.");
    // Core interns sources by serialized key, where every nonfinite ID reads
    // as null and would join unrelated points.
    for (const { domain, id } of sources)
      if (domain.trim().length === 0 || !Number.isSafeInteger(id) || id < 0)
        throw new Error("Invalid wearer seam source.");
    const declared: number[] = [];
    const points: number[] = [];
    const declarations: number[] = [];
    for (let vertex: number = 0; vertex < vertices; ++vertex) {
      const reference: number | null = references[vertex]!;
      if (reference === null) continue;
      if (!Number.isSafeInteger(reference) || reference < 0 || reference >= sources.length)
        throw new Error("Invalid wearer seam reference.");
      declared.push(vertex);
      declarations.push(reference);
      points.push(positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!);
    }
    const resolved: number[] = declared.length === 0
      ? []
      : AutoMovieCoreMath.resolveMeshPhysicalVertices({
        positions: points,
        physicalVertices: { sources, vertices: declarations },
      }).vertices;
    const identities: Map<number, number> = new Map();
    let next: number = 0;
    for (let vertex: number = 0; vertex < vertices; ++vertex) {
      if (declared[next] !== vertex) {
        physical[vertex] = rows.length;
        rows.push(vertex);
        continue;
      }
      const identity: number = resolved[next++]!;
      const point: number | undefined = identities.get(identity);
      if (point !== undefined) physical[vertex] = point;
      else {
        identities.set(identity, rows.length);
        physical[vertex] = rows.length;
        rows.push(vertex);
      }
    }
  }

  const points: number = rows.length;
  const corners: Int32Array = new Int32Array(indices.length);
  const faces: Int32Array = new Int32Array(indices.length);
  for (let i: number = 0; i < indices.length; ++i) {
    const corner: number = indices[i]!;
    if (!Number.isSafeInteger(corner) || corner < 0 || corner >= vertices)
      throw new Error("Wearer triangle corner out of range.");
    corners[i] = corner;
    faces[i] = physical[corner]!;
  }
  const count: number = indices.length / 3;
  const distinct: Uint8Array = new Uint8Array(count);
  const start: Int32Array = new Int32Array(points + 1);
  for (let t: number = 0; t < count; ++t) {
    const a: number = faces[3 * t]!;
    const b: number = faces[3 * t + 1]!;
    const c: number = faces[3 * t + 2]!;
    if (a === b || b === c || c === a) continue;
    distinct[t] = 1;
    for (const point of [a, b, c]) start[point + 1]! += 1;
  }
  for (let point: number = 0; point < points; ++point)
    start[point + 1]! += start[point]!;
  const fans: Int32Array = new Int32Array(start[points]!);
  const cursor: Int32Array = start.slice(0, points);
  for (let t: number = 0; t < count; ++t) {
    if (!distinct[t]) continue;
    for (let j: number = 0; j < 3; ++j) {
      const point: number = faces[3 * t + j]!;
      const row: number = cursor[point]!;
      cursor[point] = row + 1;
      fans[row] = t;
    }
  }
  return {
    vertices,
    points,
    physical,
    rows: Int32Array.from(rows),
    corners,
    faces,
    distinct,
    start,
    fans,
  };
}
