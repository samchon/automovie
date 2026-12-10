import type {
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSocial,
} from "@automovie/interface";

import type { HumanMutualPairRole } from "./HumanMutualPairRole";

/**
 * Arm wrestling across a table: both perform `armWrestle` on one point of the
 * table's top, `table` in world metres, and `winner` pins the other after
 * `duration` seconds of struggle (3 when absent), the forearms ending `pin`
 * degrees from upright (the law's own when absent; an angle past either arm's
 * range is refused with the angle it holds). Register the `armWrestle` law
 * with it. The pin lands 3 s after the go when `duration` is absent, the forearms
 * ending 70 degrees from upright (`armWrestle.PIN`, provisional: no timing or
 * angle study); a friendly contest, a show of strength.
 */
export const humanSocialArmWrestle: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanSocial.IArmWrestle,
  HumanMutualPairRole
> = {
  name: "armWrestle",
  roles: ["one", "other"],
  act: (
    role: HumanMutualPairRole,
    params: IAutoMovieMotionHumanSocial.IArmWrestle,
    cast: Readonly<Record<HumanMutualPairRole, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => {
    if (params === undefined)
      throw new Error("An arm wrestle states its table point and its winner");
    return {
      name: "armWrestle",
      params: {
        partner: role === "one" ? cast.other : cast.one,
        table: params.table,
        wins: params.winner === role,
        ...(params.pads?.[role] === undefined
          ? {}
          : { pad: params.pads[role] }),
        ...(params.duration === undefined
          ? {}
          : { duration: params.duration }),
        ...(params.pin === undefined ? {} : { pin: params.pin }),
      },
    };
  },
};
