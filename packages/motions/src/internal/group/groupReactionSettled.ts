import type { IAutoMovieMotionHumanBinding } from "@automovie/interface";

import type { GroupReactionPhase } from "./GroupReactionPhase";

/** The settled reaction yields to any following action. */
export function groupReactionSettled(): NonNullable<IAutoMovieMotionHumanBinding<GroupReactionPhase>["interrupts"]> {
  return {
    any: [
      {
        window: { start: "reactionSettled", end: 1 },
        kind: "inertialize",
        entry: 0,
      },
    ],
  };
}
