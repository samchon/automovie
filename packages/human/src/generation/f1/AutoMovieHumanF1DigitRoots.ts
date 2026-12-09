import type { IHumanDigitRootSetParams } from "../../internal/limbs/digit-roots/IHumanDigitRootSetParams";

/**
 * Pure F1 experimental specimen digit-root attachment preset (`ESTIMATE`) for
 * merging hand fingers and foot toes onto their closed limb domes
 * (`AutoMovieHumanRootMerge`).
 *
 * Provenance and maturity:
 * - Stations stand beside each digit's MCP or MTP joint in reference-pose mm;
 *   reach shares under 1 let diving sides cross cleanly under the limb skin,
 *   while border digits (index, pinky, big toe) stay within 5 % of 1.
 * - Phase-indexed blend chords are wide over dorsal knuckles and bounded by
 *   half the interdigital web gap between neighbours.
 * - Optional `places` register nearly tangential rays (thumb metacarpal,
 *   fifth toe) at explicit signed clearances against the parent limb skin.
 * - Single-specimen `ESTIMATE` calibrated on matched F1 renders and 10 %
 *   anthropometric sweeps; provisional until derived from realized web gaps
 *   and surface curvature radii.
 */
export const AutoMovieHumanF1DigitRoots: IHumanDigitRootSetParams = {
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
  leg: [
    {
      digit: "toe.big",
      root: { station: -6, reach: [1, 0.97, 0.97, 0.9], bury: 14 },
      chords: [5, 4, 4, 2, 2, 1, 0.8, 3],
    },
    {
      digit: "toe.index",
      root: { station: 0, reach: [1.02, 0.85, 0.85, 0.85], bury: 12 },
      chords: [6, 3, 0.8, 1, 2, 1, 0.8, 3],
    },
    {
      digit: "toe.middle",
      root: { station: 0, reach: [1.02, 0.85, 0.85, 0.85], bury: 12 },
      chords: [5, 2.5, 0.5, 0.5, 1, 0.5, 0.5, 2.5],
    },
    {
      digit: "toe.ring",
      root: { station: 0, reach: [1.02, 0.85, 0.85, 0.85], bury: 12 },
      chords: [5, 2.5, 0.5, 0.5, 1, 0.5, 0.5, 2.5],
    },
    {
      digit: "toe.little",
      root: { station: -2, reach: [0.95, 0.8, 0.95, 0.95], bury: 14 },
      chords: [5, 2.5, 0.8, 0.8, 1.2, 0.8, 0.6, 1.5],
      places: [
        { knot: 0, side: 0, proud: 0.1 },
        { knot: 0, side: 3, proud: -0.4 },
      ],
    },
  ],
};
