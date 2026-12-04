import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMovieHumanBodyAnthropometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalProfile,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuditTangleModel,
} from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { STAND_RELAXED } from "../../compose/locomotion/STAND_RELAXED";
import { standRelaxedSolve } from "../../compose/locomotion/standRelaxedSolve";
import { standUprightAlign } from "../../compose/locomotion/standUprightAlign";
import { prepareBendFloorThumb } from "../../everyday/internal/prepareBendFloorThumb";
import {
  humanColliderPlacementSided,
} from "../../posture/internal/humanColliderPlacementSided";
import { humanLimbReads } from "../../posture/internal/humanLimbReads";
import { humanSettledJoints } from "../../posture/internal/humanSettledJoints";
import { prepareHumanBodyChains } from "./prepareHumanBodyChains";

/** Prepare the body's rig and solve the properties the motion laws share. */
export function createHumanBody(
  skeleton: IAutoMovieSkeleton,
  profile: IAutoMoviePhysicalProfile,
  anthropometry?: IAutoMovieHumanBodyAnthropometry,
): IAutoMovieMotionHumanBody {
  // Each bone's record and rest joint, at the bone's own index, which is
  // read off its name once.
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  const bones: (IAutoMovieBone | undefined)[] = [];
  for (const bone of skeleton.bones) {
    const index: number = AutoMovieEngineBoneIndex[bone.bone];
    const above: IAutoMovieVector3 =
      bone.parent === null
        ? origin
        : rest[AutoMovieEngineBoneIndex[bone.parent]]!;
    rest[index] = {
      x: above.x + bone.rest.translation.x,
      y: above.y + bone.rest.translation.y,
      z: above.z + bone.rest.translation.z,
    };
    bones[index] = bone;
  }
  const {
    measure,
    surfaces,
  }: Pick<IAutoMovieMotionHumanBody, CreateHumanBody> =
    AutoMovieEngineKinematics.measureAutoMovieHumanoidBodyWithSurfaces(
      skeleton,
      profile,
    );
  const topology: IAutoMovieMotionHumanBody["topology"] =
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const poseResolution: IAutoMovieMotionHumanBody["poseResolution"] =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
      topology,
    );
  const chains: IAutoMovieMotionHumanBody["chains"] = prepareHumanBodyChains(
    skeleton,
    poseResolution,
  );
  const massModel: IAutoMovieMotionHumanBody["massModel"] =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFromRig(
      poseResolution,
      profile,
    );

  // The colliders at rest, mirrored left from right once here, and the bones
  // they ride, read off the rig, its rest joints and the profile alone.
  const hulled: IAutoMoviePhysicalProfile =
    AutoMovieEnginePhysics.attachPhysicalProfileHulls(profile);
  const colliders: IAutoMovieMotionHumanBody["colliders"] =
    humanColliderPlacementSided({ skeleton, profile: hulled, rest });
  const colliderBones: IAutoMovieMotionHumanBody["colliderBones"] =
    poseResolution.prepareBones(colliders.bones);
  const projection: IAutoMovieMotionHumanBody["projection"] =
    AutoMovieEngineKinematics.prepareClampPose(skeleton);
  const settled: IAutoMovieMotionHumanBody["settled"] =
    humanSettledJoints(skeleton);
  const reads: IAutoMovieMotionHumanBody["reads"] = humanLimbReads(
    skeleton,
    poseResolution,
    chains,
  );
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
      measure:
        anthropometry === undefined
          ? measure
          : { ...measure, handBreadth: anthropometry.handBreadth },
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

  // The body's solved properties, each solved here once on the record of the
  // ones before it: the unloaded hanging arms on the rig's own rest, then the
  // quiet stance's alignment on the rig's rest column, the relaxed hanging
  // arms on the aligned stance, the tangle model on the solved stance, and
  // each flat hand's thumb twist. No solve reads what is solved after it.
  const unsolved: Pick<IAutoMovieMotionHumanBody, CreateHumanBodySolved> = {
    upright: REST_COLUMN,
    relaxed: STAND_RELAXED,
    tangle: UNTANGLED,
    hanging: UNHUNG,
    flatThumb: UNTURNED,
  };
  const unhung: IAutoMovieMotionHumanBody = record(unsolved);
  const hanging: IAutoMovieMotionHumanBody["hanging"] = {
    left: AutoMovieMotionHumanBend.hanging(unhung, "left"),
    right: AutoMovieMotionHumanBend.hanging(unhung, "right"),
  };
  const upright: IAutoMovieMotionHumanBody["upright"] = standUprightAlign(
    record({ ...unsolved, hanging }),
  );
  const relaxed: IAutoMovieMotionHumanBody["relaxed"] = standRelaxedSolve(
    record({ ...unsolved, hanging, upright }),
  );
  const tangle: IAutoMovieMotionHumanBody["tangle"] =
    AutoMovieMotionHumanAuditTangleModel.build(
      record({ ...unsolved, hanging, upright, relaxed }),
    );
  const thumbless: IAutoMovieMotionHumanBody = record({
    ...unsolved,
    hanging,
    upright,
    relaxed,
    tangle,
  });
  const flatThumb: IAutoMovieMotionHumanBody["flatThumb"] = {
    left: prepareBendFloorThumb(thumbless, "left")(ORIGIN_POSTURE),
    right: prepareBendFloorThumb(thumbless, "right")(ORIGIN_POSTURE),
  };
  return record({ upright, relaxed, tangle, hanging, flatThumb });
}

/*
 * The alternatives of `CreateHumanBody`'s site.
 */
type CreateHumanBody = "measure" | "surfaces";

/*
 * The body's fields solved in stages from the records before them.
 */
type CreateHumanBodySolved =
  | "upright"
  | "relaxed"
  | "tangle"
  | "hanging"
  | "flatThumb";

/*
 * The flat thumbs' twists before they are solved. Their own solve
 * (`bendFloorThumb`) reads none.
 */
const UNTURNED: IAutoMovieMotionHumanBody["flatThumb"] = {
  left: 0,
  right: 0,
};

/*
 * A posture at the origin the flat thumbs are solved in: the thumb's clearance
 * reads only the hand's own frame.
 */
const ORIGIN_POSTURE: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

/*
 * The hanging arms before they are solved. Their own solve
 * (`AutoMovieMotionHumanBend.hanging`) reads none.
 */
const UNHUNG: IAutoMovieMotionHumanBody["hanging"] = {
  left: null,
  right: null,
};

/*
 * The tangle model before it is built: no segment. No solve before the model's
 * own reads a body's tangle model (`AutoMovieMotionHumanAuditTangleModel`).
 */
const UNTANGLED: IAutoMovieMotionHumanBody["tangle"] = {
  parts: [],
  related: [],
  arms: { left: [], right: [] },
  rest: [],
  stance: [],
  baseline: [],
};

/*
 * The rig's rest column, unaligned: the trunk, neck and head at their rest
 * angles and no forward lean, the record the quiet-stance alignment is solved
 * from (`standUpright.align`).
 */
const REST_COLUMN: IAutoMovieMotionHumanBody["upright"] = {
  joints: {},
  lean: 0,
};
