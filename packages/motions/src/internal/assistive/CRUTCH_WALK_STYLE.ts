import type { crutchWalk } from "./crutchWalk";

/** How a walk between two crutches goes. No source gives these numbers; they are authored choices. */
export const CRUTCH_WALK_STYLE: crutchWalk.IStyle = {
  tipLift: 0.03,
  footLift: 0.04,
  past: 1,
  lean: 5,
  press: 5,
  spared: { hip: 20, knee: 50, ankle: 0 },
  partial: 0.15,
};
