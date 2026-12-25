import type { IGarmentDrawing } from "./IGarmentDrawing";
import { garmentLineKey } from "./garmentLineKey";
import {
  acosBinary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";

/**
 * Give every free edge of a drawn cloth a round lip.
 *
 * The surface is the middle of the outermost cloth. The lip runs from there to the inner
 * face of the plies that the edge's finish states.
 *
 * @param thickness Metres of one cloth.
 * @param tolerance Metres by which the flat faces of a lip may miss its round.
 * @returns The faces and flat coordinates with the lips, and a function that takes the
 *   points of the drawing and returns the positions of all vertices.
 */
export function prepareGarmentLips(
  { surface: { points, count, indices: inner, flat }, stacks }: IGarmentDrawing,
  thickness: number,
  tolerance: number,
): { indices: number[]; uvs: number[]; place: (
  xyz: Float64Array,
) => Float64Array
} {
  const faces: number[] = [...inner];
  const uvs: number[] = [...flat];
  // A free line belongs to one face, and keeps the cloth on its left.
  const lines: Map<string, [number, number] | null> = new Map();
  for (let i: number = 0; i < inner.length; ++i) {
    const [a, b]: [number, number] = [
      inner[i]!,
      inner[i % 3 === 2 ? i - 2 : i + 1]!,
    ];
    const key: string = garmentLineKey(points[a]!, points[b]!);
    lines.set(key, lines.has(key) ? null : [a, b]);
  }
  const free: [number, number][] = [...lines.values()].filter(
    (line) => line !== null,
  );
  /** Radius of the round at a point, from the middle of the outermost cloth to the inner face. */
  const radius = (point: number): number => ((stacks.get(point) ??
    1) -
    1 / 2) * thickness /
    2;
  // A chord over the angle a leaves r (1 - cos(a / 2)) of an arc of radius r uncovered.
  const widest: number = free.reduce(
    (most, [a]) => Math.max(most, radius(points[a]!)),
    0,
  );
  const turns: number = tolerance < widest
    ? Math.ceil(Math.PI / 2 / acosBinary64(1 - tolerance / widest))
    : 1;
  const round: readonly number[] = Array.from(
    { length: turns },
    (_, i) => (i + 1) / turns,
  );
  /** The first vertex of the lip at each point of a free line. */
  const lips: Map<number, number> = new Map();
  const drawn: number = points.length;
  const lip = (vertex: number): number => {
    const point: number = points[vertex]!;
    let first: number | undefined = lips.get(point);
    if (first === undefined) {
      first = drawn + lips.size * turns;
      lips.set(point, first);
      for (let i: number = 0; i < turns; ++i)
        uvs.push(uvs[2 * vertex]!, uvs[2 * vertex + 1]!);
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

  return { indices: faces, uvs, place: (xyz) => {
    const positions: Float64Array = new Float64Array(3 * (drawn + lips.size * turns));
    for (let v: number = 0; v < drawn; ++v)
      for (let axis: number = 0; axis < 3; ++axis)
        positions[3 * v + axis] = xyz[3 * points[v]! + axis]!;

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
            sinBinary64(half * Math.PI) * out[axis]! - (1 - cosBinary64(half * Math.PI)) * n[axis]!);
    }
    return positions;
  } };
}

/** The direction of a way, or none where there is no way. */
function unit(x: number, y: number, z: number): [number, number, number] {
  const length: number = hypotBinary64(x, y, z);
  return length > 0 ? [x / length, y / length, z / length] : [0, 0, 0];
}
