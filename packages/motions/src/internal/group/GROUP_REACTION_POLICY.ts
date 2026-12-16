import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import type { GroupReactionPhase } from "./GroupReactionPhase";

/** The decisive reaction overlays the support. Each occurrence binds its own cut. */
export const GROUP_REACTION_POLICY: IAutoMovieMotionHumanComposition<GroupReactionPhase>["policy"] = {
  decisive: "reaction",
  overlay: true,
};
