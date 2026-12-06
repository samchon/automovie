import type { IAutoMoviePhysicalProfile, IAutoMoviePhysicalRecoveryState } from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalSupportSole } from "../../physics/AutoMovieEnginePhysicalSupportSole";
import type { IAuthoredCaptureDesired } from "./IAuthoredCaptureDesired";
import type { IPhysicalBalanceDisturbanceFoot } from "./IPhysicalBalanceDisturbanceFoot";
import { preparePhysicalAuthoredCapture } from "./preparePhysicalAuthoredCapture";
import { preparePhysicalBalancePlanOmega } from "./preparePhysicalBalancePlanOmega";
import { preparePhysicalSupportSoleFoot } from "../physical-support/preparePhysicalSupportSoleFoot";
import { preparePhysicalSupportSoleSide } from "../physical-support/preparePhysicalSupportSoleSide";

export function preparePhysicalBalanceDisturbance(
  profile: IAutoMoviePhysicalProfile,
  limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[],
): (
  state: IAutoMoviePhysicalRecoveryState,
  sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
  stated: AutoMovieEnginePhysicalBalance.IDisturbance,
) => NonNullable<IAutoMoviePhysicalRecoveryState["span"]> {
  const planOmega: ReturnType<
    typeof preparePhysicalBalancePlanOmega
  > = preparePhysicalBalancePlanOmega(profile);
  const capture: ReturnType<typeof preparePhysicalAuthoredCapture> =
    preparePhysicalAuthoredCapture(profile);
  const feet: IPhysicalBalanceDisturbanceFoot[] = limbs.map(
    (limb, index): IPhysicalBalanceDisturbanceFoot => ({
      foot: preparePhysicalSupportSoleFoot(
        profile,
        limb.bone,
        index,
      ),
      side: preparePhysicalSupportSoleSide(limbs, index),
    }),
  );
  return (
    state: IAutoMoviePhysicalRecoveryState,
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    stated: AutoMovieEnginePhysicalBalance.IDisturbance,
  ): NonNullable<IAutoMoviePhysicalRecoveryState["span"]> => {
    const omega: number = state.omega ?? planOmega(sense, state);
    const authored: IAuthoredCaptureDesired = capture(
      sense,
      state,
      omega,
    );
    return {
    time: sense.time,
    center: { ...sense.center },
    velocity: { ...sense.velocity },
    omega,
    mass: sense.profile.mass,
    gravity: sense.gravity,
    feet: feet.map(
      ({ foot, side }): AutoMovieEnginePhysicalSupportSole.IFoot =>
        foot(sense, state, side(sense)),
    ),
    authored: {
      position: { ...authored.position },
      velocity: { ...authored.velocity },
    },
    pushes: stated.pushes.map(
      (
        push: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush,
      ) => ({
        time: push.seconds,
        velocity: { ...push.velocity },
      }),
    ),
    maximumStep: sense.policy.maximumStep,
    ...(sense.policy.reactionDelay !== undefined
      ? { reactionDelay: sense.policy.reactionDelay }
      : {}),
    floor: sense.floor,
  };
  };
}
