import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Length of a tape taut from a to b over points, bridging hollows, on the
 * side `out` points to: the hull chain between the two ends in the plane
 * of the chord and `out`.
 */
export function humanTrunkPathsTaut(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  out: AutoMovieVector3Tuple,
  points: readonly AutoMovieVector3Tuple[],
): number {
  const d: AutoMovieVector3Tuple = sub(b, a);
  const L: number = norm(d);
  const u: AutoMovieVector3Tuple = scale(d, 1 / L);
  const o: AutoMovieVector3Tuple = sub(out, scale(u, dot(out, u)));
  const n: AutoMovieVector3Tuple = scale(o, 1 / (norm(o) || 1));
  const flat: [number, number][] = [
    [0, 0] as [number, number],
    ...points
      .map((p: AutoMovieVector3Tuple): [number, number] => [
        dot(sub(p, a), u),
        dot(sub(p, a), n),
      ])
      .filter(
        (q: [number, number]): boolean => q[0] > 0 && q[0] < L && q[1] > 0,
      ),
    [L, 0] as [number, number],
  ].sort((p, q): number => p[0] - q[0]);
  // The upper hull from the first end to the last.
  const hull: [number, number][] = [];
  for (const p of flat) {
    while (hull.length >= 2) {
      const o2: [number, number] = hull[hull.length - 2]!;
      const c: [number, number] = hull[hull.length - 1]!;
      if (
        (c[0] - o2[0]) * (p[1] - o2[1]) - (c[1] - o2[1]) * (p[0] - o2[0]) >=
        0
      )
        hull.pop();
      else break;
    }
    hull.push(p);
  }
  let sum: number = 0;
  for (let i: number = 1; i < hull.length; i++)
    sum += Math.hypot(
      hull[i]![0] - hull[i - 1]![0],
      hull[i]![1] - hull[i - 1]![1],
    );
  return sum;
}

function sub(
  a: readonly number[],
  b: readonly number[],
): [number, number, number] {
  return [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
}

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function norm(a: readonly number[]): number {
  return Math.hypot(a[0]!, a[1]!, a[2]!);
}

function scale(a: readonly number[], s: number): [number, number, number] {
  return [a[0]! * s, a[1]! * s, a[2]! * s];
}
