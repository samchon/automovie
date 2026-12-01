import type {
  IAutoMovieMotionHumanDisarm,
  IAutoMovieMotionHumanHostageHold,
  IAutoMovieMotionHumanRegistration,
} from "@automovie/interface";

import { AutoMovieMotionHumanHostage } from "./AutoMovieMotionHumanHostage";

/**
 * The hostage templates' rows: each template and what the grammar reads of it
 * before it prepares.
 */
export const AutoMovieMotionHumanHostageTable: {
  disarm: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanDisarm.IParams>;
  disarmed: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanDisarm.IYield>;
  hostageHold: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanHostageHold.IParams>;
  heldHostage: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanHostageHold.IHeld>;
} = {
  disarm: {
    template: AutoMovieMotionHumanHostage.disarm,
    descriptor: {
      name: "disarm",
      // Once the weapon is taken, the defender may leave for anything.
      interrupts: {
        any: [
          { window: { start: "taken", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      reads: ["partner", "prop"],
    },
  },
  disarmed: {
    template: AutoMovieMotionHumanHostage.yieldWeapon,
    descriptor: {
      name: "disarmed",
      interrupts: {},
      reads: ["partner", "prop"],
    },
  },
  hostageHold: {
    template: AutoMovieMotionHumanHostage.hold,
    descriptor: {
      name: "hostageHold",
      // Once the arms let go, the holder may leave for anything.
      interrupts: {
        any: [
          { window: { start: "loosed", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      reads: ["partner"],
    },
  },
  heldHostage: {
    template: AutoMovieMotionHumanHostage.held,
    descriptor: {
      name: "heldHostage",
      interrupts: {},
      reads: ["partner"],
    },
  },
};
