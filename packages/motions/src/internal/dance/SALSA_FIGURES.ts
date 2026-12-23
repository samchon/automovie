import type { ICoupleFigure } from "./ICoupleFigure";

/**
 * The figures of a salsa, eight beats each with a rest on four and eight. The sizes of
 * the steps are authored choices.
 */
export const SALSA_FIGURES = {
  /** Break ahead on one and back on five, with a step in place between. */
  basic: {
    beats: 8, hold: "closed", end: {},
    steps: [
      { at: 0, lead: { ahead: 0.9 } }, { at: 1, lead: {} }, { at: 2, lead: {} },
      { at: 4, lead: { ahead: -0.9 } }, { at: 5, lead: {} }, { at: 6, lead: {} },
    ],
  },

  /** Break to one side on one and to the other on five. */
  side: {
    beats: 8, hold: "closed", end: {},
    steps: [
      { at: 0, lead: { aside: 0.9 } }, { at: 1, lead: {} }, { at: 2, lead: {} },
      { at: 4, lead: { aside: -0.9 } }, { at: 5, lead: {} }, { at: 6, lead: {} },
    ],
  },

  /** The basic step, a quarter round to the left. */
  turnLeft: {
    beats: 8, hold: "closed", end: { turn: 90 },
    steps: [
      { at: 0, lead: { ahead: 0.9, turn: 15 } }, { at: 1, lead: { turn: 30 } }, { at: 2, lead: { turn: 45 } },
      // Back from where the first half has turned them.
      { at: 4, lead: { way: 45, ahead: -0.9, turn: 60 } }, { at: 5, lead: { turn: 75 } }, { at: 6, lead: { turn: 90 } },
    ],
  },

  /** The basic step, a quarter round to the right. */
  turnRight: {
    beats: 8, hold: "closed", end: { turn: -90 },
    steps: [
      { at: 0, lead: { ahead: 0.9, turn: -15 } }, { at: 1, lead: { turn: -30 } }, { at: 2, lead: { turn: -45 } },
      { at: 4, lead: { way: -45, ahead: -0.9, turn: -60 } }, { at: 5, lead: { turn: -75 } }, { at: 6, lead: { turn: -90 } },
    ],
  },

  /** The follower walks once round to the right under the joined hands. */
  underarmTurn: {
    beats: 8, hold: "arch", end: {},
    steps: [
      { at: 0, lead: { ahead: -0.8 }, follow: { spin: -60 } },
      { at: 1, lead: {}, follow: { spin: -120 } },
      { at: 2, lead: {}, follow: { spin: -180 } },
      { at: 4, lead: { ahead: -0.8 }, follow: { spin: -240 } },
      { at: 5, lead: {}, follow: { spin: -300 } },
      { at: 6, lead: {}, follow: {} },
    ],
  },

  /**
   * The leader steps out of the way to the right, the follower passes before the leader,
   * and the two have changed ends.
   */
  crossbodyLead: {
    beats: 8, hold: "open", end: { turn: 180 },
    steps: [
      { at: 0, lead: { ahead: 0.9 } },
      { at: 1, lead: {} },
      { at: 2, lead: { turn: 45, apart: 1.5 }, follow: {} },
      { at: 4, lead: { turn: 90, apart: 1.5 }, follow: { apart: 0.4, spin: 30 } },
      { at: 5, lead: { turn: 135, apart: 1.5 }, follow: { apart: -0.3, spin: 105 } },
      { at: 6, lead: { turn: 180 } },
    ],
  },
} as const satisfies Readonly<Record<string, ICoupleFigure>>;
