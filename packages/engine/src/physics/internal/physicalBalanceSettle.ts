import type {
  IAutoMoviePhysicalBalanceBracing,
  IAutoMoviePhysicalBalanceExhaustion,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalBalance } from "../AutoMovieEnginePhysicalBalance";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

function physicalBalanceSettleImplementation(
  input: AutoMovieEnginePhysicalBalance.ISettleInput,
): AutoMovieEnginePhysicalBalance.ISettleResult {
  const { sense } = input;
  const goals: Record<string, IAutoMovieVector3> = Object.assign(
    Object.create(null) as Record<string, IAutoMovieVector3>,
    input.goals,
  );
  for (const [bone, offset] of Object.entries(input.state.offsets))
    if (!AutoMovieEnginePhysics.physicalRecoveryLimbSwing(input.state, bone))
      goals[bone] = AutoMovieEngineVector3.add(sense.authored(bone), offset);
  const exhaustion: IAutoMoviePhysicalBalanceExhaustion.IResult =
    AutoMovieEnginePhysicalBalance.exhaustion({
      unrecoverable: input.state.last === "unrecoverable",
      lostSince: input.state.lostSince,
      failedLanding: input.state.failedLanding,
      seconds: sense.seconds,
      duration: sense.policy.duration,
    });
  const state: IAutoMoviePhysicalRecoveryState = {
    ...input.state,
    lostSince: exhaustion.lostSince,
  };
  if (state.rootOffset)
    for (const limb of sense.limbs)
      goals[limb.bone] ??= AutoMovieEngineVector3.add(
        sense.authored(limb.bone),
        state.offsets[limb.bone] ?? { x: 0, y: 0, z: 0 },
      );
  if (!sense.policy.bracing)
    return { state, goals, rootStrength: exhaustion.exhausted ? 0 : 1 };
  const effort: IAutoMoviePhysicalBalanceBracing.IResult =
    AutoMovieEnginePhysicalBalance.bracing({
      assessment: input.assessment,
      center: sense.center,
      floor: sense.floor,
      ...sense.policy.bracing,
      exhausted: exhaustion.exhausted,
    });
  return {
    state,
    goals,
    rootStrength: effort.rootStrength,
    ...(effort.shift ? { rootShift: effort.shift } : {}),
  };
}
