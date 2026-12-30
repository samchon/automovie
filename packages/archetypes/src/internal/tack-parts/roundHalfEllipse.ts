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
  const corner: IStandingBodies.Measure = M.over(1, M.cosine(22.5));
  return [0, 45, 90, 135, 180].map((angle) => [
    M.times(M.times(corner, M.cosine(angle)), across),
    M.times(M.times(corner, M.sine(angle)), depth),
  ]);
}
