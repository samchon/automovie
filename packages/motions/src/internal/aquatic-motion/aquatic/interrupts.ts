import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Inertialize when leaving from `relax` through the end of the planned
 * action. A water-polo defender or keeper also leaves while it only treads,
 * from its start to its `raise`: the eggbeater is cyclic support, which
 * another water action takes over at any phase.
 *
 * A motion without a `relax` cue cannot open the first window. The second is
 * read only for a cut outside the first, and a motion without a `raise` cue
 * refuses it.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [
    { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
    { window: { start: 0, end: "raise" }, kind: "inertialize", entry: 0 },
  ],
};
