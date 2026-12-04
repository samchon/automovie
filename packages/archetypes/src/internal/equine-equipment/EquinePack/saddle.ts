import type { ISaddleResult } from "./ISaddleResult";
import { MULE } from "./MULE";
import { CARGO } from "./CARGO";

/**
 * The cargo saddle's size for an equid: its pads along and across the back,
 * its weight and its rigged weight, scaled from the manual's mule by height
 * and by height cubed.
 * Parameter withers: The equid's height at the withers, metres.
 * Returns: The pads' length along and width across the back, metres, and the
 * saddle's mass and its rigged mass, kilograms.
 */
export function saddle(withers: number): Readonly<ISaddleResult> {
  const ratio: number = withers / MULE;
  return {
    along: CARGO.along * ratio,
    across: CARGO.across * ratio,
    mass: CARGO.mass * ratio ** 3,
    rigged: CARGO.rigged * ratio ** 3,
  };
}
