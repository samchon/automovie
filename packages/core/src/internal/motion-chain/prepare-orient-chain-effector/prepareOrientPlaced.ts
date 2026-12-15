import type {
  AutoMovieHumanoidBone,
  IAutoMovieChainBone,
  IAutoMovieJointAxes,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { prepareBoneMap } from "../../motion-retargeting/prepareBoneMap";
import { prepareResolveChainEffectorBaseRotation } from "../resolve-chain-effector-base-rotation/prepareResolveChainEffectorBaseRotation";
import type { IOrientChainEffectorSource as IPrepareOrientChainEffectorOrientChainEffectorSource } from "./IOrientChainEffectorSource";
import type { IOrientPlaced } from "./IOrientPlaced";

/**
 * Resolve only the mid and end frames on an unprepared chain while admitting
 * every authored joint in record order.
 */
export function prepareOrientPlaced(
  props: IPrepareOrientChainEffectorOrientChainEffectorSource,
  axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  effectorRest: IAutoMovieQuaternion,
): (pose: IAutoMoviePose) => IOrientPlaced {
  const lowerIndex: number = AutoMovieCoreBoneIndex[props.chain.lower];
  const effectorIndex: number = AutoMovieCoreBoneIndex[props.chain.effector];
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    prepareBoneMap(props.skeleton, props.topology, axes, props.restFrames, [
      props.chain.lower,
      props.chain.effector,
    ]);
  const fixedFrame: (
    pose: IAutoMoviePose,
    lower: IAutoMovieChainBone,
    end: IAutoMovieChainBone,
  ) => IAutoMovieQuaternion = prepareResolveChainEffectorBaseRotation({
    ...props,
    jointAxes: axes,
  });
  return (pose: IAutoMoviePose): IOrientPlaced => {
    const resolved: IAutoMovieResolvedBones = resolve(pose);
    const lower: IAutoMovieChainBone = resolved[lowerIndex]!;
    const end: IAutoMovieResolvedBone | undefined = resolved[effectorIndex];
    return {
      lower,
      restInverse: AutoMovieCoreQuaternion.inverse(
        end !== undefined ? fixedFrame(pose, lower, end) : effectorRest,
      ),
    };
  };
}
