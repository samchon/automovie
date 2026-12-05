import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHumanLimbView } from "../../internal/limb-chain-placement/IHumanLimbView";
import { humanLimbChain } from "../../internal/limb-chain-placement/humanLimbChain";
import { mirrorHumanLimb } from "../../internal/bone-symmetry/mirrorHumanLimb";
import { mirrorHumanPose } from "../../internal/bone-symmetry/mirrorHumanPose";
import { prepareAdmitHumanLimbPose } from "../../internal/body-kinematics/prepareAdmitHumanLimbPose";
import { prepareHumanLimbRequest } from "../../internal/limb-chain-placement/prepareHumanLimbRequest";
import { prepareHumanLimbView } from "../../internal/limb-chain-placement/prepareHumanLimbView";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/**
 * The swivel and branch of a posed limb.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Returns: The reader of its seed in the fit's frame (a left limb's in its
 * mirror image) from the posed body; null for a chain that is not hinged or is
 * degenerate, or an end joint the rig lacks.
 */
export function prepareReadHumanLimbSeed(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (pose: IAutoMoviePose) => IAutoMovieSwivelSeed | null {
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const side: AutoMovieHumanLimb = left ? mirrorHumanLimb(limb) : limb;
  const chain: IAutoMoviePlantChain = humanLimbChain(side);
  const effector: number = AutoMovieEngineBoneIndex[chain.effector];
  const bones = preparePoseBones(body, [chain.effector]);
  const request = prepareHumanLimbRequest(body, side);
  const upper = prepareJoint(chain.upper);
  const lower = prepareJoint(chain.lower);
  const admit: ReturnType<typeof prepareAdmitHumanLimbPose> =
    prepareAdmitHumanLimbPose(body);
  const read: ReturnType<typeof prepareHumanLimbView> = prepareHumanLimbView(
    body,
    limb,
    humanLimbChain(limb),
  );
  return (pose: IAutoMoviePose): IAutoMovieSwivelSeed | null => {
    // Read on the records the chain's frames depend on
    // (`prepareHumanLimbView`), a left limb's in their mirror image; the whole
    // pose is admitted first.
    admit(pose);
    const view: IHumanLimbView = read(pose, NOWHERE, []);
    const [upperAt, lowerAt]: NonNullable<IHumanLimbView["seed"]> = view.seed!;
    const image: IAutoMoviePose = left ? mirrorHumanPose(view.pose) : view.pose;
    const end: IAutoMovieResolvedBone | undefined = bones(image)[effector];
    if (end === undefined) return null;
    const seed = AutoMovieEngineMotionKinematics.prepareReadHingedChainSeed(
      request(image, {
        point: end.worldPosition,
        bend: end.worldPosition,
      }),
    );
    return seed(
      end.worldPosition,
      upper(image.joints[upperAt]),
      lower(image.joints[lowerAt]),
    );
  };
}

/**
 * A bone's last record in a pose, clinical zero where it has none.
 */
function prepareJoint(
  bone: AutoMovieHumanoidBone,
): (joint: IAutoMovieJointPose | undefined) => IAutoMovieJointPose {
  return (joint: IAutoMovieJointPose | undefined): IAutoMovieJointPose =>
    joint ?? { bone, flexion: 0, abduction: 0, twist: 0 };
}

/**
 * A goal that rides no bone, for a reading that has none: only its absent
 * attachment is read.
 */
const NOWHERE: IAutoMovieHumanLimbGoal = {
  point: { x: 0, y: 0, z: 0 },
  bend: { x: 0, y: 0, z: 0 },
};
