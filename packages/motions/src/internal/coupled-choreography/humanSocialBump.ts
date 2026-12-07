import type { IAutoMovieMotionHumanMutual } from "@automovie/interface";

import type { HumanMutualPairRole } from "./HumanMutualPairRole";
import type { IHumanSocialBumpParams } from "./IHumanSocialBumpParams";

/**
 * A fist bump between two people: both perform `fistBump`. With `window`,
 * film seconds, the fists meet no earlier than its `from` and part at its
 * `to` (`motionMeeting.IWindow`).
 */
export const humanSocialBump: IAutoMovieMotionHumanMutual<IHumanSocialBumpParams, HumanMutualPairRole> = {
  name: "fistBump",
  roles: ["one", "other"],
  act: (
    role: HumanMutualPairRole,
    params: IHumanSocialBumpParams,
    cast: Readonly<Record<HumanMutualPairRole, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => ({
    name: "fistBump",
    params: {
      partner: role === "one" ? cast.other : cast.one,
      ...(params?.window === undefined ? {} : { window: params.window }),
    },
  }),
};
