import { MEASURE } from "../authored-measures/MEASURE";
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
  const corner: IStandingBodies.Measure = MEASURE.over(1, MEASURE.cosine(22.5));
  return [0, 45, 90, 135, 180].map((angle) => [
    MEASURE.times(MEASURE.times(corner, MEASURE.cosine(angle)), across),
    MEASURE.times(MEASURE.times(corner, MEASURE.sine(angle)), depth),
  ]);
}
