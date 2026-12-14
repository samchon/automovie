import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineDefaultJointAxes,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineMotionKinematics,
  AutoMovieEngineMotionPlanting,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieAngleRange,
  IAutoMovieHingedArmSwivel,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAdmitHumanLimbPose } from "../../internal/body-kinematics/prepareAdmitHumanLimbPose";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { mirrorHumanLimb } from "../../internal/bone-symmetry/mirrorHumanLimb";
import { mirrorHumanPose } from "../../internal/bone-symmetry/mirrorHumanPose";
import type { IHumanLimbView } from "../../internal/limb-chain-placement/IHumanLimbView";
import { humanLimbChain } from "../../internal/limb-chain-placement/humanLimbChain";
import { prepareHumanLimbRequest } from "../../internal/limb-chain-placement/prepareHumanLimbRequest";
import { prepareHumanLimbView } from "../../internal/limb-chain-placement/prepareHumanLimbView";
import { NOWHERE } from "./prepare-read-human-limb-seed/NOWHERE";
import { prepareJoint } from "./prepare-read-human-limb-seed/prepareJoint";

const ORIGIN: IAutoMovieVector3 = Object.freeze({ x: 0, y: 0, z: 0 });
const IDENTITY: IAutoMovieQuaternion = Object.freeze({
  x: 0,
  y: 0,
  z: 0,
  w: 1,
});

/**
 * The swivel and branch of a posed limb.
 *
 * Hoists the rig-only chain constants, clinical bases, joint composers, hinge
 * flexion range and swivel geometry once per `(body, limb)` preparation (as
 * pinocchio's model/data split), so each pose query evaluates only the chain
 * parent frame, target branches and swivel angle with no cross-call cache.
 *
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
  const upper = prepareJoint(chain.upper);
  const lower = prepareJoint(chain.lower);
  const admit: ReturnType<typeof prepareAdmitHumanLimbPose> =
    prepareAdmitHumanLimbPose(body);
  const read: ReturnType<typeof prepareHumanLimbView> = prepareHumanLimbView(
    body,
    limb,
    humanLimbChain(limb),
  );
  const jointAxes: Partial<
    Record<AutoMovieHumanLimb extends never ? never : keyof typeof AutoMovieEngineBoneIndex, IAutoMovieJointAxes>
  > = body.poseResolution.jointAxes ?? AutoMovieEngineHumanoidJointAxes;
  const constants: AutoMovieEngineMotionPlanting.IChainConstants | null =
    AutoMovieEngineMotionPlanting.prepareChainConstants({
      skeleton: body.skeleton,
      chain,
      jointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    });
  if (constants === null) {
    const bones = preparePoseBones(body, [chain.effector]);
    const request = prepareHumanLimbRequest(body, side);
    return (pose: IAutoMoviePose): IAutoMovieSwivelSeed | null => {
      admit(pose);
      const view: IHumanLimbView = read(pose, NOWHERE, []);
      const [upperAt, lowerAt]: NonNullable<IHumanLimbView["seed"]> = view.seed!;
      const image: IAutoMoviePose = left
        ? mirrorHumanPose(view.pose)
        : view.pose;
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
  const constraint = constants.lowerDomain.constraint;
  if (constraint === null || constraint.abduction !== null) {
    return (pose: IAutoMoviePose): null => {
      admit(pose);
      return null;
    };
  }
  const upperBasis: IAutoMovieJointAxes = constants.rig.basis(
    chain.upper,
    "decomposeJointRotation axes",
  );
  const lowerBasis: IAutoMovieJointAxes = constants.rig.basis(
    chain.lower,
    "decomposeJointRotation axes",
  );
  const lowerAxes: IAutoMovieJointAxes =
    jointAxes[chain.lower] ?? AutoMovieEngineDefaultJointAxes;
  const range: IAutoMovieAngleRange | null = readHingeRange(
    constants.lowerDomain,
    lowerAxes,
    lowerBasis,
    AutoMovieEngineHumanoidRestFrame[chain.lower],
  );
  const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      upperBasis,
      AutoMovieEngineHumanoidRestFrame[chain.upper],
    );
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      lowerBasis,
      AutoMovieEngineHumanoidRestFrame[chain.lower],
    );
  const swivelChain: AutoMovieEngineHingedArmSwivel.IChain = {
    midOffset: constants.lowerOffset,
    midRest: constants.lowerRotation,
    endOffset: constants.effectorOffset,
    hinge: lowerAxes.flexion,
  };
  const swivelPrepare = AutoMovieEngineHingedArmSwivel.prepare(swivelChain);
  const swivelOf = AutoMovieEngineHingedArmSwivel.prepareRead(swivelChain);
  const placeChain = AutoMovieEngineMotionPlanting.preparePlaceChainPlant(
    constants,
  );
  const parentBone = constants.parent;
  const parentIndex: number | undefined =
    parentBone === null ? undefined : AutoMovieEngineBoneIndex[parentBone];
  const bones = preparePoseBones(
    body,
    parentBone === null ? [chain.effector] : [parentBone, chain.effector],
  );
  return (pose: IAutoMoviePose): IAutoMovieSwivelSeed | null => {
    // Read on the records the chain's frames depend on
    // (`prepareHumanLimbView`), a left limb's in their mirror image; the whole
    // pose is admitted first.
    admit(pose);
    const view: IHumanLimbView = read(pose, NOWHERE, []);
    const [upperAt, lowerAt]: NonNullable<IHumanLimbView["seed"]> = view.seed!;
    const image: IAutoMoviePose = left ? mirrorHumanPose(view.pose) : view.pose;
    const resolved: IAutoMovieResolvedBones = bones(image);
    const end: IAutoMovieResolvedBone | undefined = resolved[effector];
    if (end === undefined) return null;
    const parentFrame: AutoMovieEngineMotionPlanting.IPlaceChainPlantParent | undefined =
      parentIndex === undefined
        ? {
            worldPosition: image.root?.translation ?? ORIGIN,
            worldRotation: image.root?.rotation ?? IDENTITY,
          }
        : resolved[parentIndex];
    if (parentFrame === undefined) return null;
    const upperFrame = placeChain(parentFrame).upper;
    const posed: IAutoMovieHingedArmSwivel.IPreparedTarget = swivelPrepare(
      upperFrame,
    ).target(end.worldPosition, range ?? undefined);
    const branches: IAutoMovieHingedArmSwivel.IStop[] | null = posed.branches();
    if (branches === null || branches.length === 0) return null;
    const upperJoint: IAutoMovieJointPose = upper(image.joints[upperAt]);
    const lowerJoint: IAutoMovieJointPose = lower(image.joints[lowerAt]);
    const root: IAutoMovieQuaternion = composeUpper(upperJoint);
    const mid: IAutoMovieQuaternion = composeLower(lowerJoint);
    let branch: number = 0;
    let nearest: number = Infinity;
    for (let index: number = 0; index < branches.length; ++index) {
      const apart: number = AutoMovieEngineQuaternion.angle(
        posed.pose(branches[index]!.theta)(0).lower,
        mid,
      );
      if (apart < nearest) {
        nearest = apart;
        branch = index;
      }
    }
    return {
      swivel: swivelOf(
        upperFrame,
        end.worldPosition,
        root,
        branches[branch]!.theta,
      ),
      branch,
      ...(typeof lowerJoint.twist === "number" ? { twist: lowerJoint.twist } : {}),
    };
  };
}

/**
 * The mid joint's flexion range as rotation about its own hinge, radians,
 * matching `readHingeRange` in the engine's hinged-arm fit.
 */
function readHingeRange(
  lowerDomain: IAutoMovieJointRotationDomain,
  axes: IAutoMovieJointAxes,
  basis: IAutoMovieJointAxes,
  restFrame: IAutoMovieRestFrame | undefined,
): IAutoMovieAngleRange | null {
  const flexion: IAutoMovieAngleRange | null | undefined =
    lowerDomain.constraint?.flexion;
  if (flexion === null || flexion === undefined) return null;
  const length: number = AutoMovieEngineVector3.length(axes.flexion);
  if (length < 1e-6) return null;
  const hinge: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axes.flexion,
    1 / length,
  );
  const about: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(hinge);
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      basis,
      restFrame,
    );
  const read = (degrees: number): number =>
    decompose(about(degrees)).flexion ?? 0;
  const offset: number = read(0);
  const slope: number = read(1) - offset;
  if (Math.abs(Math.abs(slope) - 1) > 1e-6) return null;
  const ends: [number, number] = [
    (flexion.min - offset) / slope,
    (flexion.max - offset) / slope,
  ];
  return {
    min: (Math.min(...ends) * Math.PI) / 180,
    max: (Math.max(...ends) * Math.PI) / 180,
  };
}
