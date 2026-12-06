import type { IThrowersEstimates } from "./IThrowersEstimates";

/*
 * The two throwers among the long tools: a hand sling and a spear-thrower
 * (atlatl), each with its read sizes and the measured speeds it throws at, and
 * the contacts a throwing act reads.
 *
 * A sling hangs folded from the hand at the top, both cords down to the pouch
 * at the origin: `grip` is the finger loop, `release` the release cord's knot
 * held between thumb and finger, and `pouch` the pouch a stone sits in, facing
 * up. An atlatl lies along `+Y` from its butt at the origin: `grip` is its
 * handle with the finger loops, and `spur` the hook at the far end whose groove
 * takes the dart's butt, facing along the shaft.
 */
/**
 * The finger loop's size and the knot's, metres, and an atlatl's thickness,
 * metres: estimates, no source read giving them (searched: Finney 2005, Skov
 * 2013, Carter 1933, Kidder and Guernsey 1919, Museums Victoria;
 * records-sling-atlatl.md).
 */
export const THROWERS_ESTIMATES: Readonly<IThrowersEstimates> = {
  loop: 0.025,
  knot: 0.015,
  thickness: 0.012,
};
