import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePlantChain,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareReadHumanFrame } from "../../frame-composition/prepareReadHumanFrame";
import { humanLimbChain } from "../../limb-chain-placement/humanLimbChain";

/**
 * A stopped limb's planted goal: its end joint and middle joint as its action
 * displays them at the stop.
 */
export function goal(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segments: readonly IAutoMovieMotionHumanSegment[],
  limb: AutoMovieHumanLimb,
  time: number,
): IAutoMovieHumanLimbGoal {
  const chain: IAutoMoviePlantChain = humanLimbChain(limb);
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    person.performer.body,
    [chain.effector, chain.lower],
  )(
    prepareReadHumanFrame({
      performer: person.performer,
      initial: person.initial,
      standing: person.standing,
      ready: person.ready,
      segments,
    })(time).pose,
  );
  const end: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[chain.effector]]!;
  return {
    point: end.worldPosition,
    rotation: end.worldRotation,
    bend: bones[AutoMovieEngineBoneIndex[chain.lower]]!.worldPosition,
    planted: true,
  };
}
