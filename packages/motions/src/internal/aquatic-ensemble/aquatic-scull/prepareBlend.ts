import type { Segment } from "./Segment";
import type { IStroke } from "./IStroke";

/**
 * The stroke from its segments: the handle travels the segments' shares of it.
 */
export function prepareBlend(
  shares: Readonly<Record<Segment, number>>,
): (legs: number, trunk: number, arms: number, lift: number) => IStroke {
  return (
    legs: number,
    trunk: number,
    arms: number,
    lift: number,
  ): IStroke => ({
    drive: shares.legs * legs + shares.trunk * trunk + shares.arms * arms,
    legs,
    trunk,
    arms,
    lift,
  });
}
