import type {
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSocial,
} from "@automovie/interface";

import type { HumanSocialToastOfFourRole } from "./HumanSocialToastOfFourRole";

/**
 * A toast of four: two pairs clink at once, host with guest and third with
 * fourth, each as `toast` does. With `at`, a world point in metres, all four
 * bring their glasses to that one point (first pass: the four rims are asked
 * to the same point, so they overlap there; each pair keeps its own
 * instants). `glasses` names each role's held glass; mimed with fists without
 * it. Timing as `toast`; all four glasses meet at once.
 */
export function humanSocialToastOfFour(): IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanSocial.IToastOfFour,
  HumanSocialToastOfFourRole
> {
  return {
    name: "toastOfFour",
    roles: ["host", "guest", "third", "fourth"],
    act: (
      role: HumanSocialToastOfFourRole,
      params: IAutoMovieMotionHumanSocial.IToastOfFour,
      cast: Readonly<Record<HumanSocialToastOfFourRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "fistBump",
      params: {
        partner:
          role === "host"
            ? cast.guest
            : role === "guest"
              ? cast.host
              : role === "third"
                ? cast.fourth
                : cast.third,
        ...(params?.at === undefined ? {} : { at: params.at }),
        ...(params?.glasses === undefined
          ? {}
          : { prop: params.glasses[role] }),
      },
    }),
  };
}
