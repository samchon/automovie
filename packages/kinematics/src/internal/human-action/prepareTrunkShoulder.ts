import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { ITrunkBalanceState } from "./ITrunkBalanceState";
import { prepareTrunkPosture } from "./prepareTrunkPosture";

/** Evaluate a shoulder in entry coordinates for a proposed planted reach. */
export function prepareTrunkShoulder(
  rig: IRig, entered: readonly IAutoMovieJointPose[], side: AutoMovieHumanSide, bones?: IAutoMovieResolvedBones,
) {
  const { resolve, skeleton } = rig;
  if (!resolve || !skeleton) return undefined;
  const read = prepareTrunkPosture(
    rig,
    entered,
    bones ?? resolve({ skeleton: skeleton.id, root: null, joints: [...entered] }),
  );
  if (!read) return undefined;
  const index = Index[`${side}UpperArm`];
  return (state: ITrunkBalanceState): IAutoMovieVector3 | undefined => {
    const sample = read(state, 1);
    if (!sample) return undefined;
    const point = resolve(sample.pose)[index]?.worldPosition;
    return point && Rigid.preparePoint(sample.frame)(point);
  };
}
