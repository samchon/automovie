import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreHumanoidJointAxes,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematics,
  AutoMovieCorePhysics,
  AutoMovieCoreSkeletonPose,
} from "@automovie/core";
import type {
  AutoMovieHumanSex,
  AutoMovieHumanSide,
  IAutoMovieBone,
  IAutoMovieHumanBodyAnthropometry,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalProfile,
  IAutoMovieResolvedJointAngles,
  IAutoMovieResult,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBendHanging } from "../../bend-search/readHumanBendHanging";
import { build as autoMovieMotionHumanAuditTangleModelBuild } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/build";
import { humanSettledJoints } from "../../body-kinematics/humanSettledJoints";
import { prepareBendFloorThumb } from "../../body-kinematics/prepareBendFloorThumb";
import { prepareHumanBodyChains } from "../../body-kinematics/prepareHumanBodyChains";
import { standRelaxedSolve } from "../../body-kinematics/standRelaxedSolve";
import { standUprightAlign } from "../../body-kinematics/standUprightAlign";
import {
  humanColliderPlacementSided,
} from "../../collider-placement/humanColliderPlacementSided";
import { humanLimbReads } from "../../limb-chain-placement/humanLimbReads";
import { STAND_RELAXED } from "../../locomotion/STAND_RELAXED";
import type { CreateHumanBody } from "./create-human-body/CreateHumanBody";
import type {
  CreateHumanBodySolved,
} from "./create-human-body/CreateHumanBodySolved";
import { ORIGIN_POSTURE } from "./create-human-body/ORIGIN_POSTURE";
import { REST_COLUMN } from "./create-human-body/REST_COLUMN";
import { UNHUNG } from "./create-human-body/UNHUNG";
import { UNTANGLED } from "./create-human-body/UNTANGLED";
import { UNTURNED } from "./create-human-body/UNTURNED";

/** Prepare the body's rig and solve the properties the motion laws share. */
export function createHumanBody(
  skeleton: IAutoMovieSkeleton,
  profile: IAutoMoviePhysicalProfile,
  anthropometry?: IAutoMovieHumanBodyAnthropometry,
  sex?: AutoMovieHumanSex,
): IAutoMovieResult<IAutoMovieMotionHumanBody, IAutoMovieMotionError, null> {
  // Each bone's record and rest joint, at the bone's own index, which is
  // read off its name once.
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  const bones: (IAutoMovieBone | undefined)[] = [];
  for (const bone of skeleton.bones) {
    const index: number = AutoMovieCoreBoneIndex[bone.bone];
    const above: IAutoMovieVector3 =
      bone.parent === null
        ? origin
        : rest[AutoMovieCoreBoneIndex[bone.parent]]!;
    rest[index] = {
      x: above.x + bone.rest.translation.x,
      y: above.y + bone.rest.translation.y,
      z: above.z + bone.rest.translation.z,
    };
    bones[index] = bone;
  }
  // Attach per-instance lazy hull derivation before measurement so any hull
  // built while measuring limb radii or surface rays is reused directly by
  // colliders and stance solves instead of being derived twice.
  const hulled: IAutoMoviePhysicalProfile =
    AutoMovieCorePhysics.attachPhysicalProfileHulls(profile);
  const {
    measure,
    surfaces,
  }: Pick<IAutoMovieMotionHumanBody, CreateHumanBody> =
    AutoMovieCoreKinematics.measureAutoMovieHumanoidBodyWithSurfaces(
      skeleton,
      hulled,
    );
  const topology: IAutoMovieMotionHumanBody["topology"] =
    AutoMovieCoreKinematics.indexSkeletonTopology(skeleton);
  const poseResolution: IAutoMovieMotionHumanBody["poseResolution"] =
    AutoMovieCoreSkeletonPose.prepareSkeletonPoseResolution(
      skeleton,
      AutoMovieCoreHumanoidJointAxes,
      AutoMovieCoreHumanoidRestFrame,
      topology,
    );
  const chains: IAutoMovieMotionHumanBody["chains"] = prepareHumanBodyChains(
    skeleton,
    poseResolution,
  );
  const massModel: IAutoMovieMotionHumanBody["massModel"] =
    AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassFromRig(
      poseResolution,
      hulled,
    );

  // The colliders at rest, mirrored left from right once here, and the bones
  // they ride, read off the rig, its rest joints and the profile alone.
  const colliders: IAutoMovieMotionHumanBody["colliders"] =
    humanColliderPlacementSided({ skeleton, profile: hulled, rest });
  const colliderBones: IAutoMovieMotionHumanBody["colliderBones"] =
    poseResolution.prepareBones(colliders.bones);
  const projection: IAutoMovieMotionHumanBody["projection"] =
    AutoMovieCoreKinematics.prepareClampPose(skeleton);
  const settled: IAutoMovieMotionHumanBody["settled"] =
    humanSettledJoints(skeleton);
  const reads: IAutoMovieMotionHumanBody["reads"] = humanLimbReads(
    skeleton,
    poseResolution,
    chains,
  );
  const resolvedMeasure: IAutoMovieMotionHumanBody["measure"] =
    anthropometry === undefined
      ? measure
      : { ...measure, handBreadth: anthropometry.handBreadth };
  function record({
    upright,
    relaxed,
    tangle,
    hanging,
    flatThumb,
  }: Pick<
    IAutoMovieMotionHumanBody,
    CreateHumanBodySolved
  >): IAutoMovieMotionHumanBody {
    return {
      skeleton,
      profile: hulled,
      ...(sex === undefined ? {} : { sex }),
      measure: resolvedMeasure,
      surfaces,
      topology,
      poseResolution,
      chains,

      // The rig's ROM projection is a constant of the body like its FK
      // prerequisites: one pose clamp on this rig, read by every consumer.
      projection,
      settled,

      // What each limb's fit reads of a pose is a value of the rig too.
      reads,
      tangle,
      colliderBones,
      colliders,
      massModel,
      upright,
      relaxed,
      rest,
      bones,
      hanging,
      flatThumb,
    };
  }

  // The body's solved properties, each solved on the record of the ones before
  // it: upright alignment and relaxed hanging arms run eagerly so shoulder-range
  // refusals remain immediate; hanging reference angles, the full-body tangle
  // model and flat-hand thumb twists are derived lazily per body instance on
  // first consumer read without any cross-call state.
  const unsolved: Pick<IAutoMovieMotionHumanBody, CreateHumanBodySolved> = {
    upright: REST_COLUMN,
    relaxed: STAND_RELAXED,
    tangle: UNTANGLED,
    hanging: UNHUNG,
    flatThumb: UNTURNED,
  };
  const unhung: IAutoMovieMotionHumanBody = record(unsolved);
  const upright: IAutoMovieMotionHumanBody["upright"] =
    standUprightAlign(unhung);
  const hung: ReturnType<typeof standRelaxedSolve> = standRelaxedSolve(
    record({ ...unsolved, upright }),
  );
  if (!hung.success) return hung;
  const relaxed: IAutoMovieMotionHumanBody["relaxed"] = hung.value;
  const solvedBase: IAutoMovieMotionHumanBody = record({
    ...unsolved,
    upright,
    relaxed,
  });

  const hanging: Record<
    AutoMovieHumanSide,
    IAutoMovieResolvedJointAngles | null
  > = {} as Record<AutoMovieHumanSide, IAutoMovieResolvedJointAngles | null>;
  defineLazyProperty(
    hanging,
    "left",
    (): IAutoMovieResolvedJointAngles | null =>
      readHumanBendHanging(unhung, "left"),
  );
  defineLazyProperty(
    hanging,
    "right",
    (): IAutoMovieResolvedJointAngles | null =>
      readHumanBendHanging(unhung, "right"),
  );

  const flatThumb: Record<AutoMovieHumanSide, number> = {} as Record<
    AutoMovieHumanSide,
    number
  >;
  defineLazyProperty(flatThumb, "left", (): number =>
    prepareBendFloorThumb(solvedBase, "left")(ORIGIN_POSTURE),
  );
  defineLazyProperty(flatThumb, "right", (): number =>
    prepareBendFloorThumb(solvedBase, "right")(ORIGIN_POSTURE),
  );

  const body: IAutoMovieMotionHumanBody = record({
    upright,
    relaxed,
    tangle: UNTANGLED,
    hanging,
    flatThumb,
  });
  defineLazyProperty(body, "tangle", (): IAutoMovieMotionHumanBody["tangle"] =>
    autoMovieMotionHumanAuditTangleModelBuild(solvedBase),
  );

  return {
    ...hung,
    value: body,
  };
}

function defineLazyProperty<T extends object, K extends keyof T>(
  target: T,
  key: K,
  compute: () => T[K],
): void {
  Object.defineProperty(target, key, {
    enumerable: true,
    configurable: true,
    get(): T[K] {
      const value: T[K] = compute();
      Object.defineProperty(target, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
      return value;
    },
    set(value: T[K]): void {
      Object.defineProperty(target, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    },
  });
}
