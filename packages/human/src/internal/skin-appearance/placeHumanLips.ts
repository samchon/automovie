import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Tell where a rest point of the lips lies in their own frame: across the mouth from
 * zero to one, and from the seam, zero, to the border, one on the upper lip and minus
 * one on the lower.
 *
 * The lines are read in the frontal plane. The seam is the smoothed middle of the rim
 * where the lips turn into the mouth, or halfway between the borders without a rim.
 * Where a sparse rim leaves a gap without borders, interpolate the smoothed
 * seam between its neighbouring stations. Each lip then tapers as an
 * ellipse to the corners.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the place between the seam and either border, and the least height of 1.3 mm
 *
 * @param positions Flat rest positions, metres.
 * @param rim Vertices where the lips turn into the mouth.
 * @param border Both lines of the vermilion's border, millimetres, or undefined.
 * @param heights Height of the upper and the lower lip, metres.
 * @returns The reader of a height and a place across the face, metres, or null
 *   without a border and a rim.
 */
export function placeHumanLips(
  positions: ArrayLike<number>,
  rim: readonly number[],
  border: Readonly<Record<"lower" | "upper", readonly AutoMovieVector3Tuple[]>> | undefined,
  heights: readonly [upper: number, lower: number],
): ((y: number, z: number) => readonly [across: number, place: number]) | null {
  const edge: (readonly [up: number, right: number])[] = rim.map((
    v: number,
  ): readonly [number, number] =>
    [1000 * positions[3 * v + 1]!, 1000 * positions[3 * v + 2]!]);
  edge.sort((a: readonly [number, number], b: readonly [number, number]): number => a[1] - b[1]);
  const wide: readonly number[] = border === undefined
    ? edge.map(([, right]): number => right)
    : [...border.upper, ...border.lower].map(([, , right]): number => right);
  if (wide.length === 0) return null;
  const left: number = Math.min(...wide);
  const width: number = Math.max(...wide) - left;
  if (width <= 0) return null;
  const seams: Float64Array = new Float64Array(STATIONS + 1);
  const tops: Float64Array = new Float64Array(STATIONS + 1);
  const bottoms: Float64Array = new Float64Array(STATIONS + 1);
  const reach: number = 6 * SMOOTH;
  let windowStart: number = 0;
  let previous: number = 0;
  for (let i: number = 0; i <= STATIONS; ++i) {
    const right: number = left + (width * i) / STATIONS;
    while (windowStart < edge.length && edge[windowStart]![1] < right - reach) ++windowStart;
    let sum: number = 0;
    let weight: number = 0;
    for (let k: number = windowStart; k < edge.length; ++k) {
      const [up, at]: readonly [number, number] = edge[k]!;
      if (at > right + reach) break;
      const away: number = (right - at) / SMOOTH;
      const near: number = AutoMovieGeometryMath.exp(-away * away);
      sum += near * up;
      weight += near;
    }
    const lines: readonly [number, number] | null = border === undefined
      ? null
      : [cross(border.upper, right), cross(border.lower, right)];
    if (lines !== null) {
      const middle = weight > 1e-6 ? sum / weight : (lines[0] + lines[1]) / 2;
      tops[i] = lines[0];
      bottoms[i] = lines[1];
      seams[i] = Math.min(lines[0], Math.max(lines[1], middle));
      continue;
    }
    // The two ends coincide with measured rim vertices. Between them a
    // sparse sample must still move with the head.
    if (weight <= 1e-6) continue;
    const middle = sum / weight;
    for (let j = previous + 1; j < i; ++j)
      seams[j] =
        seams[previous]! + (middle -
        seams[previous]!) * ((j -
        previous) /
        (i -
        previous));
    seams[i] = middle;
    previous = i;
  }
  if (border === undefined) for (let i = 0; i <= STATIONS; ++i) {
    const offset: number = (2 * i) / STATIONS - 1;
    const taper: number = 1000 * Math.sqrt(Math.max(0, 1 - offset * offset));
    tops[i] = seams[i]! + heights[0] * taper;
    bottoms[i] = seams[i]! - heights[1] * taper;
  }
  return (y: number, z: number): readonly [number, number] => {
    const across: number = Math.max(0, Math.min(1, (1000 * z - left) / width));
    const at: number = Math.min(STATIONS - 1, Math.floor(across * STATIONS));
    const share: number = across * STATIONS - at;
    const read = (line: Float64Array): number => (1 -
      share) * line[at]! +
      share * line[at +
      1]!;
    const seam: number = read(seams);
    const rise: number = 1000 * y - seam;
    const height: number = Math.max(
      LEAST,
      rise > 0 ? read(tops) - seam : seam - read(bottoms),
    );
    return [across, Math.max(-1, Math.min(1, rise / height))];
  };
}

/** Height at which a line from corner to corner crosses a place across the face, or that of its nearer end. */
function cross(line: readonly AutoMovieVector3Tuple[], right: number): number {
  let [, best]: AutoMovieVector3Tuple = line[0]!;
  let near: number = Infinity;
  for (let i: number = 0; i < line.length; ++i) {
    const [, up, at]: AutoMovieVector3Tuple = line[i]!;
    const [, next, to]: AutoMovieVector3Tuple = line[Math.min(
      i + 1,
      line.length - 1,
    )]!;
    const share: number = to === at
      ? 0
      : Math.max(0, Math.min(1, (right - at) / (to - at)));
    const away: number = Math.abs(at + share * (to - at) - right);
    if (away >= near) continue;
    near = away;
    best = up + share * (next - up);
  }
  return best;
}

/** Own: stations across the mouth at which the lines are kept. */
const STATIONS: number = 200;

/** Own: reach over which the rim's vertices are averaged into the seam, millimetres. */
const SMOOTH: number = 1;

/** Least height of a lip over which its places are told, millimetres; see `placeHumanLips`. */
const LEAST: number = 1.3;
