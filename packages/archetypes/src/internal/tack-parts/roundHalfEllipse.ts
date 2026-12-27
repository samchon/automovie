import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/**
 * Five points round a half ellipse from its left end over its apex to its right end, so far out
 * that the straight pieces between them touch it from outside.
 *
 * @param across Half its width, metres.
 * @param depth From its base to its apex.
 * @returns Each point's place to the left and from the base toward the apex.
 */
export function roundHalfEllipse(
  across: IStandingBodies.Measure,
  depth: IStandingBodies.Measure,
): readonly (readonly [
  aside: IStandingBodies.Measure,
  out: IStandingBodies.Measure,
])[] {
  return EIGHTHS.map(([aside, out]) => [
    M.times(aside, across),
    M.times(out, depth),
  ]);
}

/** Half a regular octagon round a circle of radius 1, a corner at each end: 1 / cos 22.5°. */
const CORNER: number = Math.sqrt(4 - 2 * Math.SQRT2);
const EIGHTHS: readonly (readonly [number, number])[] = [
  [CORNER, 0],
  [CORNER * Math.SQRT1_2, CORNER * Math.SQRT1_2],
  [0, CORNER],
  [-CORNER * Math.SQRT1_2, CORNER * Math.SQRT1_2],
  [-CORNER, 0],
];
