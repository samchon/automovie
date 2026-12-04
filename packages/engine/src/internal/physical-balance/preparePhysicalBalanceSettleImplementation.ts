import type {
  IAutoMoviePhysicalBalanceBracing,
  IAutoMoviePhysicalBalanceExhaustion,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

export function preparePhysicalBalanceSettleImplementation(
  fixed: Pick<AutoMovieEnginePhysicalBalanceTypes.ISense, "policy">,
): (
  input: AutoMovieEnginePhysicalBalance.ISettleInput,
) => AutoMovieEnginePhysicalBalance.ISettleResult {
  const { duration, bracing } = fixed.policy;
  const brace = bracing
    ? AutoMovieEnginePhysicalBalance.prepareBracing(bracing)
    : undefined;
  const limbs = fixed.policy.pattern.limbs;
  const places: Record<string, number | undefined> = Object.create(null);
  limbs.forEach(({ bone }, place): void => {
    places[bone] ??= place;
  });
  return (
    input: AutoMovieEnginePhysicalBalance.ISettleInput,
  ): AutoMovieEnginePhysicalBalance.ISettleResult => {
    const { sense } = input;
    const goals: Record<string, IAutoMovieVector3> = { ...input.goals };
    const swinging = AutoMovieEnginePhysics.physicalRecoverySwing(input.state);
    for (const [bone, offset] of Object.entries(input.state.offsets)) {
      if (swinging.some((step) => step.bone === bone)) continue;
      const place: number | undefined = places[bone];
      if (place === undefined)
        throw new TypeError("Cannot read properties of undefined (reading 'localPoint')");
      goals[bone] = AutoMovieEngineVector3.add(sense.authored(place), offset);
    }
    const exhaustion: IAutoMoviePhysicalBalanceExhaustion.IResult =
      AutoMovieEnginePhysicalBalance.exhaustion({
        unrecoverable: input.state.last === "unrecoverable",
        lostSince: input.state.lostSince,
        failedLanding: input.state.failedLanding,
        time: sense.time,
        duration,
      });
    const state: IAutoMoviePhysicalRecoveryState = {
      ...input.state,
      lostSince: exhaustion.lostSince,
    };
    if (state.rootOffset)
      for (const [place, limb] of limbs.entries())
        if (goals[limb.bone] === undefined)
          goals[limb.bone] = AutoMovieEngineVector3.add(
            sense.authored(place),
            state.offsets[limb.bone] ?? { x: 0, y: 0, z: 0 },
          );
    if (brace === undefined)
      return { state, goals, rootStrength: exhaustion.exhausted ? 0 : 1 };
    const effort: IAutoMoviePhysicalBalanceBracing.IResult =
      brace({
        assessment: input.assessment,
        center: sense.center,
        floor: sense.floor,
        exhausted: exhaustion.exhausted,
      });
    return {
      state,
      goals,
      rootStrength: effort.rootStrength,
      ...(effort.shift ? { rootShift: effort.shift } : {}),
    };
  };
}
