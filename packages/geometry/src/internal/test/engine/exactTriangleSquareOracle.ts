import { countLeastUnits } from "./countLeastUnits";

/** Exact squared distance in units of `2^-2148`, as a quotient with a positive denominator. */
interface IExactSquare {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/**
 * The exact squared distance from a point to a triangle, by trying every feature.
 *
 * The plane counts where the point stands over the inside, which the three turns
 * round the normal tell. Each edge counts at its clamped foot. The least of these
 * is the distance, also for a triangle without area.
 */
export function exactTriangleSquareOracle(
  point: readonly number[],
  corners: readonly (readonly number[])[],
): IExactSquare {
  type Vector = readonly [bigint, bigint, bigint];
  const read = (v: readonly number[]): Vector =>
    [countLeastUnits(v[0]!), countLeastUnits(v[1]!), countLeastUnits(v[2]!)];
  const less = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a: Vector, b: Vector): bigint => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a: Vector, b: Vector): Vector => [
    a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0],
  ];
  const p: Vector = read(point);
  const at: Vector[] = corners.map(read);
  const found: IExactSquare[] = [];
  const normal: Vector = cross(less(at[1]!, at[0]!), less(at[2]!, at[0]!));
  const size: bigint = dot(normal, normal);
  const edges = [0, 1, 2].map((k) => [at[k]!, at[(k + 1) % 3]!] as const);
  if (size > 0n && edges.every(([a, b]) => dot(cross(less(b, a), less(p, a)), normal) >= 0n)) {
    const height: bigint = dot(less(p, at[0]!), normal);
    found.push({ numerator: height * height, denominator: size });
  }
  for (const [a, b] of edges) {
    const along: Vector = less(b, a);
    const arm: Vector = less(p, a);
    const length: bigint = dot(along, along);
    const foot: bigint = dot(along, arm);
    if (length === 0n || foot <= 0n) found.push({ numerator: dot(arm, arm), denominator: 1n });
    else if (foot >= length) {
      const beyond: Vector = less(p, b);
      found.push({ numerator: dot(beyond, beyond), denominator: 1n });
    } else {
      const off: Vector = cross(along, arm);
      found.push({ numerator: dot(off, off), denominator: length });
    }
  }
  return found.reduce((least, next) =>
    next.numerator * least.denominator < least.numerator * next.denominator ? next : least);
}
