import type { IAutoMovieAngleRange } from "@automovie/interface";

/*
 * Prepare how much of a need one joint may legally take on one axis.
 *
 * A `null` range is **immobile**, not unconstrained: `prepareValidateJointRom` refuses
 * any non-zero value on an axis whose range is null ("does not move in twist;
 * this axis must be null or 0"), so such a joint's capacity is exactly zero.
 *
 * The share never overshoots and never flips sign, so a range that excludes
 * zero (a rig whose neck rests bent) cannot inject rotation the aim did not ask
 * for: a zero need always yields a zero share.
 */
export function prepareShareOf(
  range: IAutoMovieAngleRange | null,
): (need: number) => number {
  if (range === null) return (): number => 0;
  const most: number = Math.max(range.max, 0);
  const least: number = Math.min(range.min, 0);
  return (need: number): number =>
    need >= 0 ? Math.min(need, most) : Math.max(need, least);
}
