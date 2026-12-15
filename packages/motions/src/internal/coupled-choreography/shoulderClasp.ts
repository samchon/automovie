import type {
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import type { HumanMutualPairRole } from "./HumanMutualPairRole";

/**
 * Two facing partners within arm's reach each rest their right palm on the
 * other's left shoulder, then return their hands. Pass each role's playing and
 * chain to `AutoMovieMotionHumanChain.together`. The reaches start together and each palm
 * stays through the touch law's contact phase and the nominal `hold` dwell in
 * seconds. The touch law can stretch the dwell with the rest of the action. The
 * touch law fits the arms and refuses targets out of reach.
 *
 * Yahiro et al. (2026) studied face-to-face palm contact on the shoulder in
 * greetings and comforting gestures. Reciprocity and the default one-second
 * hold are staging choices. https://doi.org/10.5100/jje.62.75
 */
export function shoulderClasp(): IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanTouch.IHold,
  HumanMutualPairRole
> {
  return {
    name: "shoulderClasp",
    roles: ["one", "other"],
    /**
     * Each role performs a palm hold on the opposite role's left shoulder.
     */
    act: (
      role: HumanMutualPairRole,
      params: IAutoMovieMotionHumanTouch.IHold,
      cast: Readonly<Record<HumanMutualPairRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "touch",
      params: {
        target: {
          kind: "person",
          subject: role === "one" ? cast.other : cast.one,
          region: "shoulderLeft",
        },
        hand: "right",
        effector: "palm",
        kind: "hold",
        hold: params.hold ?? 1,
      } satisfies IAutoMovieMotionHumanTouch.IParams,
    }),
  };
}
