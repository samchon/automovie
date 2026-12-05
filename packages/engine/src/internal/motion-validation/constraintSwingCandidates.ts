import { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * A continuous half-angle cosine reaches its extrema at endpoints or angles
 * congruent to 0/360 modulo 720 degrees; one representative of each interior
 * extremum suffices.
 *
 * The helper owns fixed feasibility candidates while swingConeAngle remains the
 * angular metric owner.
 *
 * Null means an immobile zero axis; invalid bounds return null without invented
 * angles, and very large degree arithmetic retains binary64 phase limitations.
 *
 * Degree input, immobile-axis meaning, endpoint inclusion and malformed refusal
 * are stated.
 *
 * Fixed ceil/comparison arithmetic produces at most four scalars, independent
 * of interval width or revolution count.
 *
 * Repeated periodic extrema need one representative each; endpoint-equal
 * extrema are not appended twice.
 *
 * Only a bounded candidate array transfers to the current validation call, with
 * no angle history or native joint retained.
 */
export function constraintSwingCandidates(
  range: IAutoMovieAngleRange | null,
): number[] | null {
  if (range === null) return [0];
  if (range.min > range.max) return null;
  const candidates: number[] =
    range.min === range.max ? [range.min] : [range.min, range.max];
  const fullTurn: number = Math.ceil(range.min / 720) * 720;
  const halfTurn: number = Math.ceil((range.min - 360) / 720) * 720 + 360;
  if (fullTurn > range.min && fullTurn < range.max) candidates.push(fullTurn);
  if (halfTurn > range.min && halfTurn < range.max) candidates.push(halfTurn);
  return candidates;
}
