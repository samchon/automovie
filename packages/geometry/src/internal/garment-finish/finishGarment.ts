import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import type { IGarmentStencil } from "./IGarmentStencil";
import type { IGarmentSurface } from "./IGarmentSurface";
import { garmentLineKey } from "./garmentLineKey";
import { refineGarmentSurface } from "./refineGarmentSurface";

/**
 * Prepare the visible surface of a sewn cloth from its solved points.
 *
 * Every face is divided `levels` times along the curve of the cloth. The solved surface is
 * the middle of its outermost cloth, and every free edge gets a round lip from there to
 * the inner face of the plies that its finish states. The surface is for a picture.
 * Contacts, strains and coverage stay those of the solved cloth.
 *
 * @param thickness Metres of one cloth.
 * @param tolerance Metres by which the flat faces of a lip may miss its round.
 * @returns The surface's faces and flat coordinates, and a function that takes the
 *   solved points, three coordinates each, and returns the positions of its vertices.
 */
export function finishGarment(
  { flat, particles, indices, masses, rims, corners = [], finishes = [], folds = [] }: IAutoMovieGarmentTopology,
  thickness: number,
  levels: number,
  tolerance: number,
): {
  indices: number[];
  uvs: number[];
  place: (points: ArrayLike<number>) => Float64Array;
} {
  let surface: IGarmentSurface = {
    points: particles, flat: flat.flatMap(({ x, y }) => [x, y]), indices, count: masses.length,
    creases: new Set(folds.flatMap(({ degrees, edges }) =>
      degrees ? edges.map(([a, b]) => garmentLineKey(particles[a]!, particles[b]!)) : [])),
    corners: new Set(corners),
  };
  const plies: ReadonlyMap<string, number> = new Map(finishes.map((one) => [one.opening, one.plies]));
  /** Cloths at each point of a rim. Where two finishes meet, the thicker one. */
  const stacks: Map<number, number> = new Map();
  for (const rim of rims)
    for (const [i, name] of rim.names.entries())
      for (const point of [rim.particles[i]!, rim.particles[(i + 1) % rim.particles.length]!])
        stacks.set(point, Math.max(stacks.get(point) ?? 1, plies.get(name) ?? 1));
  const stages: (readonly IGarmentStencil[])[] = [];
  for (let level: number = 0; level < levels; ++level) {
    const { surface: next, added, divided } = refineGarmentSurface(surface);
    // A new point of an edge has the finish of the line it divides.
    for (const [i, ends] of divided.entries()) {
      const [a, b]: (number | undefined)[] = ends.map((point) => stacks.get(point));
      if (a !== undefined && b !== undefined) stacks.set(surface.count + i, Math.min(a, b));
    }
    surface = next;
    stages.push(added);
  }
  const { points, count } = surface;
  const faces: number[] = [...surface.indices];
  const uvs: number[] = [...surface.flat];

  // A free line belongs to one face, and keeps the cloth on its left.
  const lines: Map<string, [number, number] | null> = new Map();
  for (let i: number = 0; i < faces.length; ++i) {
    const [a, b]: [number, number] = [faces[i]!, faces[i % 3 === 2 ? i - 2 : i + 1]!];
    const key: string = garmentLineKey(points[a]!, points[b]!);
    lines.set(key, lines.has(key) ? null : [a, b]);
  }
  const free: [number, number][] = [...lines.values()].filter((line) => line !== null);
  /** Radius of the round at a point, from the middle of the outermost cloth to the inner face. */
  const radius = (point: number): number => ((stacks.get(point) ?? 1) - 1 / 2) * thickness / 2;
  // A chord over the angle a leaves r (1 - cos(a / 2)) of an arc of radius r uncovered.
  const widest: number = free.reduce((most, [a]) => Math.max(most, radius(points[a]!)), 0);
  const turns: number = tolerance < widest ? Math.ceil(Math.PI / 2 / Math.acos(1 - tolerance / widest)) : 1;
  const round: readonly number[] = Array.from({ length: turns }, (_, i) => (i + 1) / turns);
  /** The first vertex of the lip at each point of a free line. */
  const lips: Map<number, number> = new Map();
  const drawn: number = points.length;
  const lip = (vertex: number): number => {
    const point: number = points[vertex]!;
    let first: number | undefined = lips.get(point);
    if (first === undefined) {
      first = drawn + lips.size * turns;
      lips.set(point, first);
      for (let i: number = 0; i < turns; ++i) uvs.push(uvs[2 * vertex]!, uvs[2 * vertex + 1]!);
    }
    return first;
  };
  for (const [a, b] of free) {
    let [left, right]: [number, number] = [a, b];
    const [from, to]: [number, number] = [lip(a), lip(b)];
    for (let i: number = 0; i < turns; ++i) {
      faces.push(right, left, from + i, right, from + i, to + i);
      [left, right] = [from + i, to + i];
    }
  }
  const inner: readonly number[] = surface.indices;

  return { indices: faces, uvs, place: (solved) => {
    const xyz: Float64Array = new Float64Array(3 * count);
    for (let i: number = 0; i < 3 * masses.length; ++i) xyz[i] = solved[i]!;
    let at: number = 3 * masses.length;
    for (const stage of stages)
      for (const stencil of stage)
        for (let axis: number = 0; axis < 3; ++axis) {
          let sum: number = 0;
          for (const [point, weight] of stencil) sum += weight * xyz[3 * point + axis]!;
          xyz[at++] = sum;
        }
    const positions: Float64Array = new Float64Array(3 * (drawn + lips.size * turns));
    for (let v: number = 0; v < drawn; ++v)
      for (let axis: number = 0; axis < 3; ++axis) positions[3 * v + axis] = xyz[3 * points[v]! + axis]!;

    const normals: Float64Array = new Float64Array(3 * count);
    const tangents: Float64Array = new Float64Array(3 * count);
    for (let i: number = 0; i < inner.length; i += 3) {
      const [a, b, c]: [number, number, number] = [3 * points[inner[i]!]!, 3 * points[inner[i + 1]!]!, 3 * points[inner[i + 2]!]!];
      if (![a, b, c].some((p) => lips.has(p / 3))) continue;
      const [ux, uy, uz]: [number, number, number] = [xyz[b]! - xyz[a]!, xyz[b + 1]! - xyz[a + 1]!, xyz[b + 2]! - xyz[a + 2]!];
      const [wx, wy, wz]: [number, number, number] = [xyz[c]! - xyz[a]!, xyz[c + 1]! - xyz[a + 1]!, xyz[c + 2]! - xyz[a + 2]!];
      for (const p of [a, b, c]) {
        normals[p]! += uy * wz - uz * wy;
        normals[p + 1]! += uz * wx - ux * wz;
        normals[p + 2]! += ux * wy - uy * wx;
      }
    }
    for (const [a, b] of free) {
      const [p, q]: [number, number] = [3 * points[a]!, 3 * points[b]!];
      for (let axis: number = 0; axis < 3; ++axis) {
        const way: number = xyz[q + axis]! - xyz[p + axis]!;
        tangents[p + axis]! += way;
        tangents[q + axis]! += way;
      }
    }
    for (const [point, first] of lips) {
      const p: number = 3 * point;
      const n: [number, number, number] = unit(normals[p]!, normals[p + 1]!, normals[p + 2]!);
      const t: [number, number, number] = [tangents[p]!, tangents[p + 1]!, tangents[p + 2]!];
      const out: [number, number, number] = unit(t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]);
      for (const [i, half] of round.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          positions[3 * (first + i) + axis] = xyz[p + axis]! + radius(point) * (
            Math.sin(half * Math.PI) * out[axis]! - (1 - Math.cos(half * Math.PI)) * n[axis]!);
    }
    return positions;
  } };
}

/** The direction of a way, or none where there is no way. */
function unit(x: number, y: number, z: number): [number, number, number] {
  const length: number = Math.hypot(x, y, z);
  return length > 0 ? [x / length, y / length, z / length] : [0, 0, 0];
}
