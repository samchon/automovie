import { AutoMovieEngineHumanoidJointAxes, AutoMovieEngineHumanoidRestFrame, AutoMovieEngineKinematics, AutoMovieEngineMotionPlanting, AutoMovieEnginePhysics, AutoMovieEngineSkeletonPose, AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieBone,
  IAutoMovieHumanBodyAnthropometry,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalProfile,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuditTangleModel } from "../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { AutoMovieMotionHumanBend } from "../authoring/AutoMovieMotionHumanBend";
import { bendFloorThumb } from "../everyday/internal/bendFloorThumb";
import { humanLimbReads } from "../posture/internal/humanLimbReads";
import { humanSettledJoints } from "../posture/internal/humanSettledJoints";
import { standUprightAlign } from "../compose/locomotion/standUpright";
import { standRelaxedSolve } from "../compose/locomotion/standRelaxedSolve";
import { placeNeutralHumanColliders } from "../posture/internal/placeNeutralHumanColliders";
import { STAND_RELAXED } from "../compose/locomotion/stand";

/** Prepare the rig data shared by a performer's motion laws. */
export namespace AutoMovieMotionHumanBody {
  /**
   * Derive a performer's body from a canonical rig and profile.
   *
   * @param skeleton The canonical rig.
   * @param profile Its physical profile.
   * @param anthropometry The measures the person's generator resolved that
   *   the rig cannot give (`IAutoMovieHumanCanonicalBody.IBody.anthropometry`);
   *   its hand breadth replaces the measure's, which a rig without a human
   *   identity reads from its hand colliders, about 5 % wide.
   * @returns The body with its measure, surfaces, topology, rest joints, bone
   *   records by name, immutable canonical FK preparation, bone-local mass
   *   model and the bones its colliders ride, and its solved properties: each
   *   side's unloaded hanging arm, the quiet-stance alignment, the relaxed
   *   hanging arms, the tangle model and each flat hand's thumb twist, all made
   *   here once and only read after. Recreate it after editing the input rig or
   *   profile.
   */
  export function create(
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
    const chains: IAutoMovieMotionHumanBody["chains"] = chainsOf(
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
      placeNeutralHumanColliders({ skeleton, profile: hulled, rest });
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
      left: bendFloorThumb(thumbless, ORIGIN_POSTURE, "left"),
      right: bendFloorThumb(thumbless, ORIGIN_POSTURE, "right"),
    };
    return record({ upright, relaxed, tangle, hanging, flatThumb });
  }

  /**
   * The same body with some joints' ranges narrowed, as a cast, a tight sleeve
   * or an injury narrows them (`AutoMovieMotionHumanLimits.narrow`).
   *
   * Every fit, check and projection reads a joint's range from the body's rig,
   * so a body whose rig carries the narrowed ranges makes every limb fit and
   * the pose clamp honour them while they fit: nothing is clamped after a fit,
   * so no contact breaks. Each narrowed axis is intersected with the rig's own
   * range (its constraint, else the engine's default humanoid table); an axis
   * the joint lacks stays locked. Only what reads the ranges is prepared again
   * (the rig's bone records, the limb chains, the limb reads, the settled
   * joints and the pose clamp); the measure, colliders, mass model and the
   * solved stance are the body's own. The result is memoized per body and set
   * of ranges, so asking again returns the same body, and narrowing a narrowed
   * body narrows its source.
   *
   * The performance uses it for the seconds an action's `limits` cover; a law
   * narrows ranges through `AutoMovieMotionHumanLimits.narrow` instead.
   *
   * @example
   *   // An elbow in a cast: flexion held between 60 and 90 degrees.
   *   const cast = AutoMovieMotionHumanBody.narrow(body, {
   *     leftLowerArm: {
   *       flexion: { minimum: 60, maximum: 90 },
   *       abduction: { minimum: 0, maximum: 0 },
   *       twist: { minimum: -90, maximum: 90 },
   *     },
   *   });
   *
   * @param body The body.
   * @param joints The narrowed ranges by bone, clinical degrees; each within
   *   the body's own (`AutoMovieMotionHumanLimits.of`).
   * @returns The narrowed body; when `joints` names no bone, the body itself,
   *   or the body it was narrowed from.
   */
  export function narrow(
    body: IAutoMovieMotionHumanBody,
    joints: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>
    >,
  ): IAutoMovieMotionHumanBody {
    // The named ranges as authored, each resolved to its bone's record by one
    // scan where the records are written.
    const ranges: [string, IAutoMovieMotionHumanLimits.IJoint | undefined][] =
      Object.entries(joints);
    const source: IAutoMovieMotionHumanBody = body.source ?? body;
    if (ranges.length === 0) return source;

    const records: IAutoMovieBone[] = source.skeleton.bones.map(
      (bone: IAutoMovieBone): IAutoMovieBone => {
        const joint: IAutoMovieMotionHumanLimits.IJoint | undefined =
          ranges.find(([name]): boolean => name === bone.bone)?.[1];
        const own: IAutoMovieJointConstraint | null =
          AutoMovieEngineKinematics.getConstraint(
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
      bones[AutoMovieEngineBoneIndex[record.bone]] = record;
    });
    const chains: IAutoMovieMotionHumanBody["chains"] = chainsOf(
      skeleton,
      source.poseResolution,
    );
    return {
      ...source,
      source,
      skeleton,
      bones,
      chains,
      projection: AutoMovieEngineKinematics.prepareClampPose(skeleton),
      settled: humanSettledJoints(skeleton),
      reads: humanLimbReads(skeleton, source.poseResolution, chains),
    };
  }
}

/*
 * A rig's limb chain constants for every limb it has, on the tables every limb
 * fit of a body passes (`prepareHumanLimbFit`), which the body's fit readers
 * are for.
 */
function chainsOf(
  skeleton: IAutoMovieSkeleton,
  poseResolution: IAutoMovieMotionHumanBody["poseResolution"],
): IAutoMovieMotionHumanBody["chains"] {
  function constants(
    upper: AutoMovieHumanoidBone,
    lower: AutoMovieHumanoidBone,
    effector: AutoMovieHumanoidBone,
  ): AutoMovieEngineMotionPlanting.IChainConstants | null {
    return AutoMovieEngineMotionPlanting.prepareChainConstants({
      skeleton,
      chain: { upper, lower, effector },
      jointAxes: poseResolution.jointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    });
  }
  const leftArm: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("leftUpperArm", "leftLowerArm", "leftHand");
  const leftLeg: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("leftUpperLeg", "leftLowerLeg", "leftFoot");
  const rightArm: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("rightUpperArm", "rightLowerArm", "rightHand");
  const rightLeg: AutoMovieEngineMotionPlanting.IChainConstants | null =
    constants("rightUpperLeg", "rightLowerLeg", "rightFoot");
  return {
    ...(leftArm === null ? {} : { leftArm }),
    ...(leftLeg === null ? {} : { leftLeg }),
    ...(rightArm === null ? {} : { rightArm }),
    ...(rightLeg === null ? {} : { rightLeg }),
  };
}

/*
 * A joint constraint narrowed to clinical ranges: each present axis
 * intersected with the range, a swing-twist limit's twist likewise, and a
 * flexed abduction's cap held under the abduction's maximum. An absent axis
 * stays locked.
 */
function narrowed(
  own: IAutoMovieJointConstraint,
  joint: IAutoMovieMotionHumanLimits.IJoint,
): IAutoMovieJointConstraint {
  const cut = (
    interval: IAutoMovieAngleRange,
    range: IAutoMovieMotionHumanLimits.IRange,
  ): IAutoMovieAngleRange => ({
    min: Math.max(interval.min, range.minimum),
    max: Math.min(interval.max, range.maximum),
  });
  return {
    ...own,
    flexion: own.flexion === null ? null : cut(own.flexion, joint.flexion),
    abduction:
      own.abduction === null ? null : cut(own.abduction, joint.abduction),
    twist: own.twist === null ? null : cut(own.twist, joint.twist),
    ...(own.swingTwist === undefined || own.swingTwist === null
      ? {}
      : {
          swingTwist: {
            ...own.swingTwist,
            twist: cut(own.swingTwist.twist, joint.twist),
          },
        }),
    ...(own.abductionFlexed === undefined || own.abductionFlexed === null
      ? {}
      : {
          abductionFlexed: {
            ...own.abductionFlexed,
            max: Math.min(own.abductionFlexed.max, joint.abduction.maximum),
          },
        }),
  };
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
