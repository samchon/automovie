import type {
  IAutoMoviePhysicalBalanceBracing,
  IAutoMoviePhysicalBalanceExhaustion,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalBalance } from "../AutoMovieEnginePhysicalBalance";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

export function preparePhysicalBalanceSettleImplementation(
  fixed: Pick<AutoMovieEnginePhysicalBalanceTypes.ISense, "policy">,
): (
  input: AutoMovieEnginePhysicalBalance.ISettleInput,
) => AutoMovieEnginePhysicalBalance.ISettleResult {
  const { duration, bracing } = fixed.policy;
  return (
    input: AutoMovieEnginePhysicalBalance.ISettleInput,
  ): AutoMovieEnginePhysicalBalance.ISettleResult => {
  const { sense } = input;
  const goals: Record<string, IAutoMovieVector3> = { ...input.goals };
  for (const [bone, offset] of Object.entries(input.state.offsets))
    if (!AutoMovieEnginePhysics.physicalRecoveryLimbSwing(input.state, bone))
      goals[bone] = AutoMovieEngineVector3.add(sense.authored(bone), offset);
  const exhaustion: IAutoMoviePhysicalBalanceExhaustion.IResult =
    AutoMovieEnginePhysicalBalance.exhaustion({
      unrecoverable: input.state.last === "unrecoverable",
      lostSince: input.state.lostSince,
      failedLanding: input.state.failedLanding,
      seconds: sense.seconds,
      duration,
    });
  const state: IAutoMoviePhysicalRecoveryState = {
    ...input.state,
    lostSince: exhaustion.lostSince,
  };
  if (state.rootOffset)
    for (const limb of sense.limbs)
      if (goals[limb.bone] === undefined)
        goals[limb.bone] = AutoMovieEngineVector3.add(
        sense.authored(limb.bone),
        state.offsets[limb.bone] ?? { x: 0, y: 0, z: 0 },
      );
  if (!bracing)
    return { state, goals, rootStrength: exhaustion.exhausted ? 0 : 1 };
  const effort: IAutoMoviePhysicalBalanceBracing.IResult =
    AutoMovieEnginePhysicalBalance.bracing({
      assessment: input.assessment,
      center: sense.center,
      floor: sense.floor,
      ...bracing,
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
