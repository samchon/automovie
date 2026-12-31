import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Point = AutoMovieVector3Tuple;
type Ends = readonly [Point | undefined, Point | undefined];

/**
 * Build one periodic cubic lattice, in mm, shared by production and
 * the independent atlas realizer. Differencing the entire control lines
 * carries both terms of the derivative of each physical handle L D.
 */
export function prepareHumanJoinBand(
  lines: readonly (readonly Point[])[],
  normals?: readonly Ends[],
) {
  const n = lines.length;
  const controls: Point[] = [];
  // One physical transverse coordinate for all four control curves. Its
  // step is the mean length of the two exposed borders between meridians.
  const steps: number[] = lines.map((line, i) => {
    const next = lines[(i + 1) % n]!;
    return (AutoMovieGeometrySolidVector.distance(line[0]!, next[0]!) + AutoMovieGeometrySolidVector.distance(line[3]!, next[3]!)) / 2;
  });
  // The derivative of the boundary curve lies in its common tangent
  // plane. Apply the same correction to its handle, preserving the full
  // derivative of the handle vector, including the change of its length.
  const corrections: [Point[], Point[]] = [[], []];
  for (const j of [0, 3, 1, 2]) {
    const derivative: Point[] = lines.map((line, i) => {
      const previous: number = (i + n - 1) % n;
      const h: number = steps[previous]!;
      const k: number = steps[i]!;
      if (h === 0 || k === 0) return [0, 0, 0];
      const slope: Point = AutoMovieGeometrySolidVector.combine([
        [k / (h * (h + k)), AutoMovieGeometrySolidVector.sub(line[j]!, lines[previous]![j]!)],
        [h / (k * (h + k)), AutoMovieGeometrySolidVector.sub(lines[(i + 1) % n]![j]!, line[j]!)],
      ]);
      const end: 0 | 1 = j <= 1 ? 0 : 1;
      const normal: Point | undefined = normals?.[i]?.[end];
      if (!normal) return slope;
      corrections[end][i] ??= AutoMovieGeometrySolidVector.scale(normal, AutoMovieGeometrySolidVector.dot(slope, normal));
      const adjustment: Point = corrections[end][i];
      return AutoMovieGeometrySolidVector.sub(slope, adjustment);
    });
    for (let i = 0; i < n; ++i) {
      const a = lines[i]![j]!;
      const b = lines[(i + 1) % n]![j]!;
      const span: number = steps[i]! / 3;
      const slot: number = 3 * (j * n + i);
      controls[slot] = a;
      controls[slot + 1] = AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(derivative[i]!, span));
      controls[slot + 2] = AutoMovieGeometrySolidVector.sub(b, AutoMovieGeometrySolidVector.scale(derivative[(i + 1) % n]!, span));
    }
  }
  const ids = (i: number): number[] => Array.from({ length: 16 }, (_, k) =>
    Math.floor(k / 4) * 3 * n + ((3 * i + k % 4) % (3 * n)));
  const transverse = (i: number, t: number): Point => {
    const s = 1 - t;
    const weights = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    const out: Point = [0, 0, 0];
    for (let j = 0; j < 4; ++j) {
      const k = j * 3 * n + 3 * i;
      const a = controls[k]!;
      const b = controls[k + 1]!;
      const w = 3 * weights[j]!;
      out[0] += w * (b[0] - a[0]);
      out[1] += w * (b[1] - a[1]);
      out[2] += w * (b[2] - a[2]);
    }
    return out;
  };
  return { controls, ids, transverse, steps };
}
