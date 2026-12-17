import { EQUINE_PACK_CARGO } from "./EQUINE_PACK_CARGO";
import { EQUINE_PACK_MULE } from "./EQUINE_PACK_MULE";
import type { IEquinePackSaddleResult } from "./IEquinePackSaddleResult";

/**
 * The cargo saddle's size for an equid: its pads along and across the back,
 * its weight and its rigged weight, scaled from the manual's mule by height
 * and by height cubed.
 * @param withers The equid's height at the withers, metres.
 * @returns The pads' length along and width across the back, metres, and the
 * saddle's mass and its rigged mass, kilograms.
 */
export function saddleEquinePack(
  withers: number,
): Readonly<IEquinePackSaddleResult> {
  const ratio: number = withers / EQUINE_PACK_MULE;
  return {
    along: EQUINE_PACK_CARGO.along * ratio,
    across: EQUINE_PACK_CARGO.across * ratio,
    mass: EQUINE_PACK_CARGO.mass * ratio ** 3,
    rigged: EQUINE_PACK_CARGO.rigged * ratio ** 3,
  };
}
