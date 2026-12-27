import type { IAutoMovieHumanBodyMeasures, IAutoMovieVector3 } from "@automovie/interface";

/** Skin that stands no farther than this before the median is no bust point, in millimetres. */
const LEAST: number = 2;
/** Millimetres to both sides of the foremost point in which its place is refined. */
const NEAR: number = 10;

/**
 * Straight breadth between both bust points on the section of the chest at their height, in millimetres. A bust point is the foremost
 * point of its breast (ISO 8559-1, ANSUR 1988). Where the skin of a side stands nowhere before that of the median, as on men and flat
 * chests, there is none.
 *
 * The outline has a point every few millimetres, and the skin runs nearly level there. So the place is that of the top of a parabola
 * through the points beside the foremost one.
 */
export function readHumanBustPointWidth(
  { points, chords }: { readonly points: readonly IAutoMovieVector3[]; readonly chords?: readonly (readonly [number, number])[] },
  sex: IAutoMovieHumanBodyMeasures["sex"], noMark: string,
): number | string {
  if (sex !== "female" || !chords) return noMark;
  const median: number = chords.reduce((most, [i, k]) => {
    const [a, b]: [IAutoMovieVector3, IAutoMovieVector3] = [points[i]!, points[k]!];
    if (a.x < 0 === b.x < 0) return most;
    return Math.max(most, a.z + (b.z - a.z) * a.x / (a.x - b.x));
  }, -Infinity);
  const [left, right]: (number | null)[] = ([1, -1] as const).map((side) => {
    const skin: (readonly [out: number, ahead: number])[] = points.filter(({ x }) => side * x > 0).map(({ x, z }) => [side * x, z]);
    if (skin.length === 0) return null;
    const top: readonly [number, number] = skin.reduce((far, one) => (one[1] > far[1] ? one : far));
    if (top[1] < median + LEAST) return null;
    // The foremost part alone: the back of the chest lies as far out.
    return top[0] + topOf(skin.filter(([out, ahead]) => Math.abs(out - top[0]) <= NEAR && ahead > median).map(([out, ahead]) => [out - top[0], ahead - top[1]]));
  });
  return left === null || right === null ? noMark : left! + right!;
}

/** Place of the top of the parabola that lies nearest to some points, or 0 where they have none among them. */
function topOf(points: readonly (readonly [out: number, ahead: number])[]): number {
  const [n, x, xx, xxx, xxxx, z, xz, xxz]: number[] = points.reduce(
    (sums, [out, ahead]) => [1, out, out * out, out * out * out, out * out * out * out, ahead, out * ahead, out * out * ahead].map((one, i) => sums[i]! + one),
    new Array<number>(8).fill(0));
  // Cramer's rule for z = c + b x + a x x. Both share the determinant, which the place does not need.
  const bend: number = n! * (xx! * xxz! - xxx! * xz!) - x! * (x! * xxz! - xx! * xz!) + z! * (x! * xxx! - xx! * xx!);
  const slope: number = n! * (xz! * xxxx! - xxx! * xxz!) - z! * (x! * xxxx! - xxx! * xx!) + xx! * (x! * xxz! - xz! * xx!);
  const whole: number = n! * (xx! * xxxx! - xxx! * xxx!) - x! * (x! * xxxx! - xxx! * xx!) + xx! * (x! * xxx! - xx! * xx!);
  if (bend * whole >= 0) return 0;
  return Math.max(-NEAR, Math.min(NEAR, -slope / (2 * bend)));
}
