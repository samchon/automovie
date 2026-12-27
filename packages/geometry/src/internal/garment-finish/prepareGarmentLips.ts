import {
  acosBinary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import type { IGarmentDrawing } from "./IGarmentDrawing";
import { garmentLineKey } from "./garmentLineKey";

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
): { indices: number[]; uvs: number[]; particles: number[]; place: (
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
  const round = Array.from({ length: turns }, (_, i) => {
    const angle: number = (i + 1) / turns * Math.PI;
    return { angle, out: sinBinary64(angle), down: 1 - cosBinary64(angle) };
  });
  // In the flat chart the right of a free line leads out of its panel.
  const outward: Map<number, [number, number]> = new Map();
  for (const [a, b] of free) {
    const x: number = flat[2 * b + 1]! - flat[2 * a + 1]!;
    const y: number = flat[2 * a]! - flat[2 * b]!;
    const length: number = hypotBinary64(x, y);
    for (const vertex of [a, b]) {
      const sum: [number, number] = outward.get(vertex) ?? [0, 0];
      sum[0] += x / length;
      sum[1] += y / length;
      outward.set(vertex, sum);
    }
  }
  // UVs follow each panel. Position and shading follow the sewn point.
  const particles: number[] = [...points];
  const lips: Map<number, number> = new Map();
  const charts: Map<number, number> = new Map();
  const copies: [number, number][] = [];
  const drawn: number = points.length;
  for (const [vertex, [x, y]] of outward) {
    const first: number = particles.length;
    charts.set(vertex, first);
    const point: number = points[vertex]!;
    const shared: number | undefined = lips.get(point);
    const start: number = shared === undefined
      ? count + lips.size * turns
      : particles[shared]!;
    if (shared === undefined) lips.set(point, first);
    else copies.push([shared, first]);
    const length: number = hypotBinary64(x, y);
    for (const [i, { angle }] of round.entries()) {
      particles.push(start + i);
      const arc: number = radius(point) * angle;
      uvs.push(
        flat[2 * vertex]! + arc * (x / length),
        flat[2 * vertex + 1]! + arc * (y / length),
      );
    }
  }
  for (const [a, b] of free) {
    let [left, right]: [number, number] = [a, b];
    const [from, to]: [number, number] = [charts.get(a)!, charts.get(b)!];
    for (let i: number = 0; i < turns; ++i) {
      faces.push(right, left, from + i, right, from + i, to + i);
      [left, right] = [from + i, to + i];
    }
  }

  return { indices: faces, uvs, particles, place: (xyz) => {
    const positions: Float64Array = new Float64Array(3 * particles.length);
    for (let v: number = 0; v < drawn; ++v)
      for (let axis: number = 0; axis < 3; ++axis)
        positions[3 * v + axis] = xyz[3 * points[v]! + axis]!;

    if (!lips.size) return positions;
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
      for (const [i, step] of round.entries())
        for (let axis: number = 0; axis < 3; ++axis)
          positions[3 * (first + i) + axis] = xyz[p + axis]! + radius(point) * (
            step.out * out[axis]! - step.down * n[axis]!);
    }
    for (const [from, to] of copies)
      positions.copyWithin(3 * to, 3 * from, 3 * (from + turns));
    return positions;
  } };
}

/** The direction of a way, or none where there is no way. */
function unit(x: number, y: number, z: number): [number, number, number] {
  const length: number = hypotBinary64(x, y, z);
  return length > 0 ? [x / length, y / length, z / length] : [0, 0, 0];
}
