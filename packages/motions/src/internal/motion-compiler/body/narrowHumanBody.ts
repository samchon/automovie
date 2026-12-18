import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { humanSettledJoints } from "../../body-kinematics/humanSettledJoints";
import { prepareHumanBodyChains } from "../../body-kinematics/prepareHumanBodyChains";
import { humanLimbReads } from "../../limb-chain-placement/humanLimbReads";
import { narrowed } from "./narrow-human-body/narrowed";

/** Clamp selected joints on the original rig and rebuild its bound readers. */
export function narrowHumanBody(
  body: IAutoMovieMotionHumanBody,
  joints: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>
  >,
): IAutoMovieMotionHumanBody {
  const source: IAutoMovieMotionHumanBody = body.source ?? body;
  if (Object.keys(joints).length === 0) return source;

  const records: IAutoMovieBone[] = source.skeleton.bones.map(
    (bone: IAutoMovieBone): IAutoMovieBone => {
      const joint: IAutoMovieMotionHumanLimits.IJoint | undefined =
        joints[bone.bone];
      const own: IAutoMovieJointConstraint | null =
        AutoMovieCoreKinematics.getConstraint(
          bone.bone,
          bone.constraint ?? null,
        );
      return joint === undefined || own === null
        ? bone
        : { ...bone, constraint: narrowed(own, joint) };
    },
  );
  const skeleton: IAutoMovieSkeleton = { ...source.skeleton, bones: records };
  // Narrowing keeps every bone, so a record stands at its source's index.
  const bones: (IAutoMovieBone | undefined)[] = [];
  records.forEach((record: IAutoMovieBone): void => {
    bones[AutoMovieCoreBoneIndex[record.bone]] = record;
  });
  const chains: IAutoMovieMotionHumanBody["chains"] = prepareHumanBodyChains(
    skeleton,
    source.poseResolution,
  );
  // Copy fields explicitly instead of spreading `source` so lazy properties
  // (`tangle`, `hanging`, `flatThumb`) stay deferred until actually read.
  const out: IAutoMovieMotionHumanBody = {
    source,
    skeleton,
    profile: source.profile,
    ...(source.sex === undefined ? {} : { sex: source.sex }),
    measure: source.measure,
    surfaces: source.surfaces,
    topology: source.topology,
    poseResolution: source.poseResolution,
    chains,
    projection: AutoMovieCoreKinematics.prepareClampPose(skeleton),
    settled: humanSettledJoints(skeleton),
    reads: humanLimbReads(skeleton, source.poseResolution, chains),
    tangle: undefined as unknown as IAutoMovieMotionHumanBody["tangle"],
    colliderBones: source.colliderBones,
    colliders: source.colliders,
    massModel: source.massModel,
    upright: source.upright,
    relaxed: source.relaxed,
    rest: source.rest,
    bones,
    hanging: source.hanging,
    flatThumb: source.flatThumb,
  };
  Object.defineProperty(out, "tangle", {
    enumerable: true,
    configurable: true,
    get(): IAutoMovieMotionHumanBody["tangle"] {
      const value: IAutoMovieMotionHumanBody["tangle"] = source.tangle;
      Object.defineProperty(out, "tangle", {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
      return value;
    },
    set(value: IAutoMovieMotionHumanBody["tangle"]): void {
      Object.defineProperty(out, "tangle", {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    },
  });
  return out;
}
