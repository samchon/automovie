import type { ICoupleFigure } from "./ICoupleFigure";

/** The figures of a waltz, two bars each. The sizes of the steps are authored choices. */
export const WALTZ_FIGURES = {
  /** A box: ahead, side, close, back, side, close. */
  basic: {
    beats: 6, hold: "closed", end: {},
    steps: [
      { at: 0, lead: { ahead: 1.4 }, heel: "lead" },
      { at: 1, lead: { aside: -1.2, ahead: 1.4 } },
      { at: 2, lead: { aside: -1.2, ahead: 1.4 } },
      { at: 3, lead: { aside: -1.2 }, heel: "follow" },
      { at: 4, lead: {} },
      { at: 5, lead: {} },
    ],
  },

  /** A box that turns a quarter to the left in each bar. */
  turnLeft: {
    beats: 6, hold: "closed", end: { aside: -2.6, ahead: 2.6, turn: 180 },
    steps: [
      { at: 0, lead: { ahead: 1.4, turn: 45 }, heel: "lead" },
      { at: 1, lead: { ahead: 2.6, turn: 90 } },
      { at: 2, lead: { ahead: 2.6, turn: 90 } },
      { at: 3, lead: { aside: -1.4, ahead: 2.6, turn: 135 }, heel: "follow" },
      { at: 4, lead: { aside: -2.6, ahead: 2.6, turn: 180 } },
      { at: 5, lead: { aside: -2.6, ahead: 2.6, turn: 180 } },
    ],
  },

  /** A box that turns a quarter to the right in each bar. */
  turnRight: {
    beats: 6, hold: "closed", end: { aside: -2.6, ahead: -2.6, turn: -180 },
    steps: [
      { at: 0, lead: { ahead: -1.4, turn: -45 }, heel: "follow" },
      { at: 1, lead: { ahead: -2.6, turn: -90 } },
      { at: 2, lead: { ahead: -2.6, turn: -90 } },
      { at: 3, lead: { aside: -1.4, ahead: -2.6, turn: -135 }, heel: "lead" },
      { at: 4, lead: { aside: -2.6, ahead: -2.6, turn: -180 } },
      { at: 5, lead: { aside: -2.6, ahead: -2.6, turn: -180 } },
    ],
  },

  /** The follower walks once round to the right under the joined hands. */
  underarmTurn: {
    beats: 6, hold: "arch", end: {},
    steps: [
      { at: 0, lead: { ahead: -0.8 }, follow: { spin: -60 } },
      { at: 1, lead: { ahead: -0.8 }, follow: { spin: -120 } },
      { at: 2, lead: { ahead: -0.8 }, follow: { spin: -180 } },
      { at: 3, lead: {}, follow: { spin: -240 } },
      { at: 4, lead: {}, follow: { spin: -300 } },
      { at: 5, lead: {}, follow: {} },
    ],
  },
} as const satisfies Readonly<Record<string, ICoupleFigure>>;
