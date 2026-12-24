import type { ICoupleFigure } from "./ICoupleFigure";

/** The step ahead or back on one and the step to the side on two, authored choices. */
const STEP = 1.4;
const SIDE = 1.2;

/** A box that turns by quarters goes to the side along the way it went before. */
const BOX = STEP + SIDE;

/** The figures of a waltz, two bars each. */
export const WALTZ_FIGURES = {
  /** A box: ahead, side, close, back, side, close. */
  basic: {
    beats: 6, hold: "closed", end: {},
    steps: [
      { at: 0, lead: { ahead: STEP }, heel: "lead" },
      { at: 1, lead: { aside: -SIDE, ahead: STEP } },
      { at: 2, lead: { aside: -SIDE, ahead: STEP } },
      { at: 3, lead: { aside: -SIDE }, heel: "follow" },
      { at: 4, lead: {} },
      { at: 5, lead: {} },
    ],
  },

  /** A box that turns a quarter to the left in each bar. */
  turnLeft: {
    beats: 6, hold: "closed", end: { aside: -BOX, ahead: BOX, turn: 180 },
    steps: [
      { at: 0, lead: { ahead: STEP, turn: 45 }, heel: "lead" },
      { at: 1, lead: { ahead: BOX, turn: 90 } },
      { at: 2, lead: { ahead: BOX, turn: 90 } },
      { at: 3, lead: { aside: -STEP, ahead: BOX, turn: 135 }, heel: "follow" },
      { at: 4, lead: { aside: -BOX, ahead: BOX, turn: 180 } },
      { at: 5, lead: { aside: -BOX, ahead: BOX, turn: 180 } },
    ],
  },

  /** A box that turns a quarter to the right in each bar. */
  turnRight: {
    beats: 6, hold: "closed", end: { aside: -BOX, ahead: -BOX, turn: -180 },
    steps: [
      { at: 0, lead: { ahead: -STEP, turn: -45 }, heel: "follow" },
      { at: 1, lead: { ahead: -BOX, turn: -90 } },
      { at: 2, lead: { ahead: -BOX, turn: -90 } },
      { at: 3, lead: { aside: -STEP, ahead: -BOX, turn: -135 }, heel: "lead" },
      { at: 4, lead: { aside: -BOX, ahead: -BOX, turn: -180 } },
      { at: 5, lead: { aside: -BOX, ahead: -BOX, turn: -180 } },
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
