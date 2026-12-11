import type { AutoMovieHumanSide, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";


/** Report an action that needs a hand still carrying a different prop. */
export function refuseHumanOccupiedHand(
  action: string,
  side: AutoMovieHumanSide,
  prop: string,
  otherOccupied: boolean,
  since?: string,
): never {
  throw createHumanMotionAbort(occupiedHandFinding(action, side, prop, otherOccupied, since));
}

/** Return the occupied hand's authored alternatives and repair. */
export function readHumanOccupiedHand(
  action: string,
  side: AutoMovieHumanSide,
  prop: string,
  otherOccupied: boolean,
  since?: string,
  filmTime?: number,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
  return refuseHumanMotion(occupiedHandFinding(action, side, prop, otherOccupied, since), filmTime);
}

function occupiedHandFinding(
  action: string,
  side: AutoMovieHumanSide,
  prop: string,
  otherOccupied: boolean,
  since?: string,
): Parameters<typeof refuseHumanMotion>[0] {
  return {
    kind: "affordance",
    axis: "hand",
    value: side,
    feasible: {
      kind: "alternatives",
      values: otherOccupied ? [] : [side === "left" ? "right" : "left"],
    },
    reason: `${action} needs the ${side} hand, which holds ${prop}${since === undefined ? "" : ` since ${since}`}`,
    fix: `put ${prop} down or hand it over first, or perform ${action} with the free hand`,
  };
}
