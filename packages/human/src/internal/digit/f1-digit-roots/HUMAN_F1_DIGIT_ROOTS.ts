import type { IHumanDigitRootSetParams } from "../../limbs/digit-roots/IHumanDigitRootSetParams";

/**
 * Pure F1 experimental specimen digit-root attachment preset (`ESTIMATE`).
 *
 * Provisional limitation: calibrated on one experimental specimen against
 * matched renders and 10 % anthropometric sweeps; future revisions should
 * derive chords and dive reaches from realized interdigital gaps and local
 * curvature radii.
 */
export const HUMAN_F1_DIGIT_ROOTS: IHumanDigitRootSetParams = {
  arm: [
    {
      digit: "finger.thumb",
      root: { station: -2, reach: [0.9, 0.88, 0.95, 0.95], bury: 10 },
      chords: [4, 3, 2, 1.2, 2, 2.5, 3.5, 4],
      places: [
        { knot: 1, side: 0, proud: -0.7 },
        { knot: 1, side: 1, proud: -2.1 },
        { knot: 2, side: 0, proud: 0.6 },
        { knot: 2, side: 1, proud: 0.5 },
        { knot: 2, side: 0, proud: 0.5, arc: true },
        { knot: 3, side: 0, proud: 0.9 },
        { knot: 3, side: 1, proud: 0.7 },
        { knot: 3, side: 0, proud: 0.7, arc: true },
        { knot: 4, side: 0, proud: 1 },
        { knot: 4, side: 1, proud: 0.9 },
        { knot: 4, side: 0, proud: 0.8, arc: true },
      ],
    },
    {
      digit: "finger.index",
      root: { station: -2, reach: [0.97, 0.85, 0.8, 0.92], bury: 12 },
      chords: [3.5, 3, 2.5, 2, 1.5, 4, 7, 5],
    },
    {
      digit: "finger.middle",
      root: { station: 2, reach: [0.8, 0.85, 0.8, 0.9], bury: 12 },
      chords: [1.2, 1.5, 2.5, 1.5, 1.2, 3.5, 7, 3.5],
    },
    {
      digit: "finger.ring",
      root: { station: 2, reach: [0.8, 0.85, 0.8, 0.9], bury: 12 },
      chords: [1.2, 1.2, 2, 2, 1.2, 3.5, 7, 3.5],
    },
    {
      digit: "finger.pinky",
      root: { station: -2, reach: [0.8, 0.9, 1.05, 0.96], bury: 14 },
      chords: [1.5, 2, 2.5, 3, 3.5, 4, 7, 4],
    },
  ],
  // The web chords turn into the plantar surface. The fifth ray has
  // room for a broader blend on its exposed outer edge.
  leg: [
    {
      digit: "toe.big",
      root: { station: -6, reach: [1, 0.97, 0.97, 0.9], bury: 14 },
      chords: [5, 4, 4, 2, 2, 1.25, 1.25, 3],
    },
    {
      digit: "toe.index",
      root: { station: 0, reach: [1.02, 0.85, 0.85, 0.85], bury: 12 },
      chords: [6, 3, 1.25, 1.25, 2, 1.25, 1.25, 3],
    },
    {
      digit: "toe.middle",
      root: { station: 0, reach: [1.02, 0.85, 0.85, 0.85], bury: 12 },
      chords: [5, 2.5, 1.25, 1.25, 1, 1.25, 1.25, 2.5],
    },
    {
      digit: "toe.ring",
      root: { station: 0, reach: [1.02, 0.85, 0.85, 0.85], bury: 12 },
      chords: [5, 2.5, 1.25, 1.25, 1, 1.25, 1.25, 2.5],
    },
    {
      digit: "toe.little",
      root: { station: -2, reach: [0.95, 0.8, 0.95, 0.95], bury: 14 },
      chords: [5, 2.5, 1.25, 1.25, 2.6, 3.7, 4.5, 4.5],
      places: [
        { knot: 0, side: 0, proud: -1.4 },
        { knot: 0, side: 3, proud: -1.6 },
      ],
    },
  ],
};
