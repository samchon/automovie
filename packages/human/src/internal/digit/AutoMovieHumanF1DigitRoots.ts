import type { AutoMovieHumanRootMerge } from "../../generation/AutoMovieHumanRootMerge";

/**
 * Where each of f1's digits starts inside its limb and how wide it blends with
 * it (`AutoMovieHumanRootMerge`), in the order they are merged.
 *
 * A station stands beside the digit's metacarpophalangeal or
 * metatarsophalangeal joint, the first centre of its path. A reach under 1
 * lets that side of the digit dive under the limb's skin; a digit at the limb's
 * edge (index, little, big toe) keeps its outer side within 5 % so the edge
 * runs straight into it. The chords are in the digit's own phases: a finger's
 * back is `-v` (the sixth of eight), a toe's is `+u` (the first). They are wide
 * over the knuckle, where the two surfaces run on, and at most half the gap to
 * the neighbour in a web. A digit that lies along its limb names where its
 * sides stand against the limb's skin (`places`). ESTIMATE: each is set on
 * matched renders beside the reference, within what the two surfaces'
 * curvatures admit.
 */
export const AutoMovieHumanF1DigitRoots: Readonly<
  Record<"arm" | "leg", readonly IDigitRoot[]>
> = {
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

/** One digit's root. */
interface IDigitRoot {
  /** The digit's family. */
  digit: string;

  /** The digit's end inside its limb, stations at the reference pose, mm. */
  root: AutoMovieHumanRootMerge.IRoot;

  /** The blend's chords round the digit, mm. */
  chords: readonly number[];

  /** Where the sides that lie along the limb stand against its skin. */
  places?: readonly AutoMovieHumanRootMerge.IPlace[];
}
