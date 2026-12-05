import {
  AutoMovieArkitChannel,
  AutoMovieBodyRegion,
  AutoMovieExpressionPreset,
  AutoMovieGestureKind,
  AutoMovieHumanoidBone,
  IAutoMovieActionCall,
  IAutoMovieAngleRange,
  IAutoMovieBlendshapeChannel,
  IAutoMovieBone,
  IAutoMovieExpression,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieVector3,
  type AutoMovieHumanDigit,
  type AutoMovieHumanoidRegion,
  type AutoMovieHumanoidSocket,
  type AutoMovieJointTwistPlacement,
  type IAutoMovieActionTarget,
  type IAutoMovieActorContext,
  type IAutoMovieActorWorldFrame,
  type IAutoMovieArmChainFault,
  type IAutoMovieArticulatedRig,
  type IAutoMovieArticulatedRigReader,
  type IAutoMovieAxisFrame,
  type IAutoMovieBodyMeasure,
  type IAutoMovieBodyMomentum,
  type IAutoMovieBoxExcludedSwivels,
  type IAutoMovieClampPose,
  type IAutoMovieCombinePhysicalMassProperties,
  type IAutoMovieFitDigitDescent,
  type IAutoMovieFitDigitToTarget,
  type IAutoMovieFlexedAbduction,
  type IAutoMovieHingedArmSwivel,
  type IAutoMovieHingedArticulation,
  type IAutoMovieHumanoidSurfaceExtents,
  type IAutoMovieHumanoidSurfaceRays,
  type IAutoMovieHumanoidSurfaceReader,
  type IAutoMovieHumanoidSurfaceRegions,
  type IAutoMovieHumanoidSurfaces,
  type IAutoMovieJoint,
  type IAutoMovieJointAxesIssue,
  type IAutoMovieJointCoupling,
  type IAutoMovieJointInterlock,
  type IAutoMovieJointLimitClinical,
  type IAutoMovieJointLimitRange,
  type IAutoMovieJointLimitRotation,
  type IAutoMovieJointRotationDomain,
  type IAutoMovieJointRotationFrame,
  type IAutoMovieLookAt,
  type IAutoMovieLookAtBone,
  type IAutoMovieMark,
  type IAutoMovieMarkBalance,
  type IAutoMovieMarkRomOvershoot,
  type IAutoMovieMotion,
  type IAutoMovieMotionSample,
  type IAutoMoviePhysicalHullFaces,
  type IAutoMoviePhysicalProfile,
  type IAutoMoviePhysicalSegment,
  type IAutoMoviePhysicalShape,
  type IAutoMoviePhysicalShapeBounds,
  type IAutoMoviePose,
  type IAutoMoviePoseJointCodec,
  type IAutoMoviePoseRig,
  type IAutoMoviePreparedJointRotationFrame,
  type IAutoMoviePrincipalTensorFrame,
  type IAutoMovieQuaternion,
  type IAutoMovieResolveBalanceOutcome,
  type IAutoMovieResolveCenterOfMass,
  type IAutoMovieResolveHumanoidRingModules,
  type IAutoMovieResolvedBone,
  type IAutoMovieResolvedBones,
  type IAutoMovieResolvedJointAngles,
  type IAutoMovieRestFrame,
  type IAutoMovieRigidTransform,
  type IAutoMovieScanJointRom,
  type IAutoMovieSkeleton,
  type IAutoMovieSkeletonPoseResolution,
  type IAutoMovieSkeletonTopology,
  type IAutoMovieSwingTwistLimit,
  type IAutoMovieSwingTwistRange,
  type IAutoMovieSwivelArcs,
  type IAutoMovieSwivelNear,
  type IAutoMovieSwivelSeed,
  type IAutoMovieTransform,
  type IAutoMovieTwoBoneIK,
  type IAutoMovieValidateJointRom,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieYawPitch,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionSampling } from "../motion/AutoMovieEngineMotionSampling";
import { actorContextWorldFrame } from "../internal/actor-synthesis/actorContextWorldFrame";
import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import { AutoMovieEnginePhysicalInertiaTensor } from "../physics/AutoMovieEnginePhysicalInertiaTensor";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";
import { preparePhysicalShapeBounds } from "../internal/physical-bounds/preparePhysicalShapeBounds";
import { AutoMovieEngineHumanoidRestFrame } from "../rom/AutoMovieEngineHumanoidRestFrame";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import { SWING_TWIST_EDGE } from "../internal/joint-rom/SWING_TWIST_EDGE";
import { prepareToClinicalAngle as prepareClinicalAngleReader } from "../internal/joint-rom/prepareToClinicalAngle";
import { prepareToRigAngle as prepareRigAngleReader } from "../internal/joint-rom/prepareToRigAngle";
import { readJointRomConstraint } from "../internal/joint-rom/readJointRomConstraint";
import { restRelativeConstraint as convertRestRelativeConstraint } from "../internal/joint-rom/restRelativeConstraint";
import { prepareClampJointRomValues } from "../internal/joint-rom/prepareClampJointRomValues";
import { AutoMovieEngineBoneIndex } from "./AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "./AutoMovieEngineBoneNames";
import { AutoMovieEngineDefaultJointAxes } from "./AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineDistalEndSwivelReadings } from "./AutoMovieEngineDistalEndSwivelReadings";
import { type AutoMovieEngineDistalTwistSwivelRange } from "./AutoMovieEngineDistalTwistSwivelRange";
import { AutoMovieEngineGazePresetChannels } from "./AutoMovieEngineGazePresetChannels";
import { AutoMovieEngineHingedArmSwivel } from "./AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineHumanoidJointAxes } from "./AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineHumanoidSurfaceRays } from "./AutoMovieEngineHumanoidSurfaceRays";
import { AutoMovieEngineHumanoidSurfaceRegions } from "./AutoMovieEngineHumanoidSurfaceRegions";
import { AutoMovieEngineJacobian } from "./AutoMovieEngineJacobian";
import { AutoMovieEngineKinematicsJointRotation } from "./AutoMovieEngineKinematicsJointRotation";
import type { AutoMovieEngineKinematicsTypes } from "./AutoMovieEngineKinematicsTypes";
import { AutoMovieEngineSkeletonPose } from "./AutoMovieEngineSkeletonPose";
import { AutoMovieEngineSwingTwistRange } from "./AutoMovieEngineSwingTwistRange";
import { AutoMovieEngineSwivelArcs } from "./AutoMovieEngineSwivelArcs";
import { AutoMovieEngineSwivelJointReadings } from "./AutoMovieEngineSwivelJointReadings";
import { measureHumanoidNeutralBounds } from "../internal/kinematics/rest-geometry/measureHumanoidNeutralBounds";
import { prepareHumanoidNeutralBounds } from "../internal/kinematics/rest-geometry/prepareHumanoidNeutralBounds";
import type { IHingedArmBranch } from "../internal/hinged-arm-fit/IHingedArmBranch";
import type { IHingedArmScored } from "../internal/hinged-arm-fit/IHingedArmScored";
import type { IHingedArmSweep } from "../internal/hinged-arm-fit/IHingedArmSweep";
import { prepareDescendDigitTasks } from "../internal/kinematics/digit-fit/prepareDescendDigitTasks";
import type { IDigitTaskDescentReading } from "../internal/kinematics/digit-fit/IDigitTaskDescentReading";
import type { IDigitTaskDescentResult } from "../internal/kinematics/digit-fit/IDigitTaskDescentResult";
import { prepareHingedSwivelAhead } from "../internal/kinematics/hinged-swivel/prepareHingedSwivelAhead";
import { readExactHingedSwivelDeviation } from "../internal/kinematics/hinged-swivel/readExactHingedSwivelDeviation";
import type { IHingedSwivelDeferredScore } from "../internal/kinematics/hinged-swivel/IHingedSwivelDeferredScore";
import { settleHingedSwivelScore } from "../internal/kinematics/hinged-swivel/settleHingedSwivelScore";
import { readHingedSwivelSecondKey } from "../internal/kinematics/hinged-swivel/readHingedSwivelSecondKey";
import type { IHingedSwivelBoundedSweepProps } from "../internal/kinematics/hinged-swivel/IHingedSwivelBoundedSweepProps";
import type { IHingedSwivelBoundedSweepResult } from "../internal/kinematics/hinged-swivel/IHingedSwivelBoundedSweepResult";
import { prepareBoundedHingedSwivelSweep } from "../internal/kinematics/hinged-swivel/prepareBoundedHingedSwivelSweep";
import type { IHingedSwivelBoundedBranch } from "../internal/kinematics/hinged-swivel/IHingedSwivelBoundedBranch";
import type { IHingedSwivelPoleSearchProps } from "../internal/kinematics/hinged-swivel/IHingedSwivelPoleSearchProps";
import { prepareHingedSwivelPoleSearch } from "../internal/kinematics/hinged-swivel/prepareHingedSwivelPoleSearch";
import type { IHingedSwivelPoleBranch } from "../internal/kinematics/hinged-swivel/IHingedSwivelPoleBranch";
import type { IHingedSwivelSweptBranch } from "../internal/kinematics/hinged-swivel/IHingedSwivelSweptBranch";
import type { IHingedSwivelSweepResult } from "../internal/kinematics/hinged-swivel/IHingedSwivelSweepResult";
import { prepareHingedSwivelSweep } from "../internal/kinematics/hinged-swivel/prepareHingedSwivelSweep";
import { firstHingedSwivelSweptCandidate } from "../internal/kinematics/hinged-swivel/firstHingedSwivelSweptCandidate";
import { indexResolvedBones } from "../internal/kinematics/indexResolvedBones";
import { normalizeClinicalJointAxes } from "../internal/kinematics/joint-axes/normalizeClinicalJointAxes";
import { validateClinicalJointAxesBasis } from "../internal/kinematics/joint-axes/validateClinicalJointAxesBasis";
import { prepareBoxRefusedArcs } from "../internal/joint-rom/prepareBoxRefusedArcs";
import type { IHingedSwivelNearProps } from "../internal/kinematics/hinged-swivel/IHingedSwivelNearProps";
import { prepareHingedSwivelNear } from "../internal/kinematics/hinged-swivel/prepareHingedSwivelNear";
import { prepareRefineHingedSwivel } from "../internal/hinged-arm-fit/prepareRefineHingedSwivel";
import { prepareResolvePoseBone } from "../internal/kinematics/prepareResolvePoseBone";
import { prepareSphericalBoxMiss } from "../internal/joint-rom/prepareSphericalBoxMiss";
import { prepareSwingTwistExcludedSwivels } from "../internal/joint-rom/prepareSwingTwistExcludedSwivels";
import { prepareSwingTwistRefusedArcs } from "../internal/joint-rom/prepareSwingTwistRefusedArcs";

/** Pure forward-kinematics and authored-gaze operations for AutoMovie poses. */
export namespace AutoMovieEngineKinematics {
  /**
   * Prepare forward kinematics: resolve a pose against its skeleton into one
   * transform per bone.
   *
   * Each bone's local rotation is its rest rotation composed with the pose's
   * articulation (jointToQuaternion); its world rotation is the parent's
   * world rotation times that, and its world position is the parent's position
   * plus the rest translation turned by the parent's world rotation. Rest scale
   * is not applied. The walk starts at the pose's `root` transform, or the origin
   * with identity rotation when it is `null`, and visits parents before children,
   * so the result lists bones in that order. The renderer uses `localRotation`;
   * validators and solvers use the world fields.
   *
   * Only bones reachable from a null-parent root are resolved. A bone with an
   * undeclared parent, in a detached subtree or in a parent cycle is omitted, and
   * a skeleton without a root resolves to an empty array; callers that need a
   * bone gate on the topology's reachableBones, which lists the same set. A joint
   * for an undeclared or unreachable bone contributes no transform, but every
   * authored record is still admitted in order; a repeated bone takes the later
   * joint. An optional requested set returns only its reachable bones and
   * computes their ancestors, pruning unrelated subtrees after admission.
   * @param skeleton Rig the pose articulates.
   * @param jointAxes Per-bone clinical axes, such as `AutoMovieEngineHumanoidJointAxes`, for
   * the bones that declare none of their own (skeletonJointAxes); a bone
   * in neither uses the default basis.
   * @param restFrames Per-bone rest frames that read the joint angles as
   * clinical, such as `AutoMovieEngineHumanoidRestFrame`; an absent bone reads its angles as
   * rest-relative.
   * @param topology Index of the same, unchanged skeleton from
   * AutoMovieEngineKinematics.indexSkeletonTopology, reused across poses; omitted, one is built
   * for this call.
   * @param requested Optional output bone set; omitted, resolve every reachable
   * bone. Ancestors are computed internally and need not be requested.
   * @returns The reader of a pose's joint angles and root transform.
   */
  export function prepareResolvePose(
    skeleton: IAutoMovieSkeleton,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    topology: IAutoMovieSkeletonTopology = AutoMovieEngineKinematics.indexSkeletonTopology(
      skeleton,
    ),
    requested?: readonly AutoMovieHumanoidBone[],
  ): (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] {
    return preparePoseResolution(
      skeleton,
      jointAxes,
      restFrames,
      topology,
      requested,
      false,
    );
  }

  /**
   * Prepare a pose reader that returns fresh bones at their canonical indices.
   *
   * Uses {@link prepareResolvePose}'s parent-first traversal and joint admission.
   * An optional demand leaves unrequested and unreachable slots undefined.
   * A bone's world fields include the pose root in the rig's coordinate frame.
   *
   * @param skeleton The fixed rig the pose articulates.
   * @param jointAxes Host clinical axes for bones without their own declaration.
   * @param restFrames Per-bone clinical rest frames, when given.
   * @param topology A reusable index of the same unchanged skeleton.
   * @param requested Output bones, or every reachable bone when omitted.
   * @returns A reader of a pose's joint angles and root transform.
   */
  export function prepareResolvePoseMap(
    skeleton: IAutoMovieSkeleton,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
    topology: IAutoMovieSkeletonTopology = AutoMovieEngineKinematics.indexSkeletonTopology(
      skeleton,
    ),
    requested?: readonly AutoMovieHumanoidBone[],
  ): (pose: IAutoMoviePose) => IAutoMovieResolvedBones {
    return preparePoseResolution(
      skeleton,
      jointAxes,
      restFrames,
      topology,
      requested,
      true,
    );
  }

  /**
   * Prepare one solved aim's distribution over the gaze chain, `neck` then
   * `head`, so a gaze the rig's declared ranges can hold compiles inside them.
   *
   * The head takes as much of each axis as its range holds, since its rotation
   * points the eyes, and the neck takes what remains up to its own range. An
   * aim the head holds alone therefore compiles to the single `head` joint, and
   * the neck appears only when it carries something. Whatever neither range can
   * hold stays on the head unclamped, so the shot's ROM gate reports the head
   * overshooting by exactly the amount the whole chain falls short, as an
   * impossible reach does; bending the aim into range would point the actor
   * somewhere it was never told to look.
   *
   * Splitting relies on the two joints' angles adding along the chain. Both use
   * the default clinical basis, so this holds exactly for a split on one axis
   * when the head rests unrotated relative to the neck, as the canonical
   * humanoid does. Flexion and twist split together compose two non-commuting
   * rotations, so the combined aim then differs slightly from the single-bone
   * aim.
   *
   * The aim stays on the single `head` joint when there is no rig (`null`; the
   * perform-shot ROM gate does not run for a rig-less actor), when the rig
   * declares no `head` or `neck`, or when the head's parent is not the neck,
   * because rotating a neck the head does not hang from would not move the
   * head. A missing per-bone constraint falls back to the default humanoid ROM,
   * as the gate does.
   *
   * @param rig The actor's resolved skeleton, unchanged, or `null` when it has
   *   none.
   * @returns The reader of the sagittal aim in degrees, `+` down, matching the
   *   pose axis, and the transverse aim in degrees about the chain's long axis:
   *   the joints of the aim pose, parent first; abduction is always `null`, and
   *   a neck axis that carries nothing is `null`.
   */
  export function prepareGazeChainJoints(
    rig: IAutoMovieSkeleton | null,
  ): (flexionDeg: number, twistDeg: number) => IAutoMovieJointPose[] {
    const head: IAutoMovieBone | null =
      rig?.bones.find((entry: IAutoMovieBone): boolean => entry.bone === HEAD) ??
      null;
    const neck: IAutoMovieBone | null =
      rig?.bones.find((entry: IAutoMovieBone): boolean => entry.bone === NECK) ??
      null;
    if (head === null || neck === null || head.parent !== NECK)
      return (flexionDeg: number, twistDeg: number): IAutoMovieJointPose[] => [
        { bone: HEAD, flexion: flexionDeg, abduction: null, twist: twistDeg },
      ];
    const headRom: IAutoMovieJointConstraint =
      AutoMovieEngineKinematics.getConstraint(HEAD, head.constraint)!;
    const neckRom: IAutoMovieJointConstraint =
      AutoMovieEngineKinematics.getConstraint(NECK, neck.constraint)!;
    const headFlexionOf: (need: number) => number = prepareShareOf(
      headRom.flexion,
    );
    const neckFlexionOf: (need: number) => number = prepareShareOf(
      neckRom.flexion,
    );
    const headTwistOf: (need: number) => number = prepareShareOf(headRom.twist);
    const neckTwistOf: (need: number) => number = prepareShareOf(neckRom.twist);
    return (flexionDeg: number, twistDeg: number): IAutoMovieJointPose[] => {
      const headFlexion: number = headFlexionOf(flexionDeg);
      const neckFlexion: number = neckFlexionOf(flexionDeg - headFlexion);
      const headTwist: number = headTwistOf(twistDeg);
      const neckTwist: number = neckTwistOf(twistDeg - headTwist);
      const aimed: IAutoMovieJointPose = {
        bone: HEAD,
        flexion: flexionDeg - neckFlexion,
        abduction: null,
        twist: twistDeg - neckTwist,
      };
      return neckFlexion !== 0 || neckTwist !== 0
        ? [
            {
              bone: NECK,
              flexion: neckFlexion === 0 ? null : neckFlexion,
              abduction: null,
              twist: neckTwist === 0 ? null : neckTwist,
            },
            aimed,
          ]
        : [aimed];
    };
  }

  /**
   * Prepare the turn of a sampled expression's gaze channels into eye-bone
   * rotations, for a model whose IAutoMovieLookAt is `"bone"`.
   *
   * Each eye channel's weight is its gaze preset's expansion
   * (AutoMovieEngineGazePresetChannels) times the preset intensity, replaced by the
   * expression's own blendshape for that channel when it lists one, and clamped
   * to `[0, 1]`, the rules the viewer's morph
   * expansion applies. A weight scales the declared range in its direction
   * linearly. Each eye's flexion, positive down, is `down · verticalDown − up ·
   * verticalUp`; its twist, positive toward the model's own left, is `out ·
   * horizontalOuter − in · horizontalInner` on the left eye and `in ·
   * horizontalInner − out · horizontalOuter` on the right, since the left eye
   * looks out toward the left and the right eye looks in. The bone's declared
   * axes, or the host table's, decide what those clinical angles rotate about
   * when the pose is resolved.
   *
   * The turn adds to the angles the pose authors on `leftEye` and `rightEye`; an
   * eye the pose does not author joins it only when its turn is nonzero. The
   * channels move from the expression to the bones: a gaze preset becomes
   * `"neutral"` and the eye channels leave the blendshape list, so morphs and
   * expression sinks no longer receive them.
   *
   * Returns `sample` itself when `lookAt` is absent or `"expression"`, or when
   * the expression carries no gaze channel; otherwise a new sample that shares
   * the untouched joints and root with `sample`.
   * @param lookAt The model's gaze declaration, or `undefined` for none.
   * @returns The reader of a sampled pose and expression, as from
   * `sampleMotion`.
   */
  export function prepareResolveLookAt(
    lookAt: IAutoMovieLookAt | undefined,
  ): (sample: IAutoMovieMotionSample) => IAutoMovieMotionSample {
    if (lookAt?.type !== "bone")
      return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => sample;
    const range: IAutoMovieLookAtBone = lookAt;
    return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => {
      const expression: IAutoMovieExpression | null = sample.expression;
      if (expression === null) return sample;

      const preset: IGazePreset | undefined = GAZE_PRESETS.find(
        (entry: IGazePreset): boolean => entry.preset === expression.preset,
      );

    // Each channel's own listed weight, the last one listed, at its place.
      const listed: (number | undefined)[] = [];
      const unlisted: IAutoMovieBlendshapeChannel[] = [];
      for (const channel of expression.blendshapes ?? []) {
        const place: number = GAZE_CHANNELS.indexOf(channel.channel);
        if (place < 0) unlisted.push(channel);
        else listed[place] = channel.weight;
      }
      if (preset === undefined && listed.length === 0) return sample;

      const intensity: number = AutoMovieEngineMath.clampUnitInterval(
        expression.intensity,
      );
    // A listed channel holds its own weight; another holds the preset's.
      function weight(place: number): number {
        const own: number | undefined = listed[place];
        if (own !== undefined) return AutoMovieEngineMath.clampUnitInterval(own);
        const factor: number | undefined = preset?.factors[place];
        return factor === undefined
          ? 0
          : Math.max(
              0,
              AutoMovieEngineMath.clampUnitInterval(intensity * factor),
            );
      }

      function flexion(eye: IEyeChannels): number {
        return (
        weight(eye.down) * range.verticalDown -
        weight(eye.up) * range.verticalUp
      );
      }
      const left: IGazeTurn = {
      bone: "leftEye",
      flexion: flexion(LEFT_EYE),
      twist:
        weight(LEFT_EYE.out) * range.horizontalOuter -
        weight(LEFT_EYE.in) * range.horizontalInner,
    };
      const right: IGazeTurn = {
      bone: "rightEye",
      flexion: flexion(RIGHT_EYE),
      twist:
        weight(RIGHT_EYE.in) * range.horizontalInner -
        weight(RIGHT_EYE.out) * range.horizontalOuter,
    };

      let leftPosed: boolean = false;
      let rightPosed: boolean = false;
      const joints: IAutoMovieJointPose[] = sample.pose.joints.map(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
        if (joint.bone !== left.bone && joint.bone !== right.bone) return joint;
        const turn: IGazeTurn = joint.bone === left.bone ? left : right;
        if (turn === left) leftPosed = true;
        else rightPosed = true;
        return {
          ...joint,
          flexion: addGazeTurn(joint.flexion, turn.flexion),
          twist: addGazeTurn(joint.twist, turn.twist),
        };
      },
    );
      for (const turn of [left, right])
      if (
        (turn.flexion !== 0 || turn.twist !== 0) &&
        !(turn === left ? leftPosed : rightPosed)
      )
        joints.push({
          bone: turn.bone,
          flexion: addGazeTurn(null, turn.flexion),
          abduction: null,
          twist: addGazeTurn(null, turn.twist),
        });

      return {
        pose: { ...sample.pose, joints },
        expression: {
          preset: preset === undefined ? expression.preset : "neutral",
          intensity: expression.intensity,
          blendshapes: expression.blendshapes === null ? null : unlisted,
        },
      };
    };
  }

  /**
   * The two maps between a joint's clinical angles and its bone-local rotation
   * on one rig, for work that must treat a pose's joints as rotations.
   *
   * A joint's `[flexion, abduction, twist]` is an Euler chart of a rotation: at
   * the chart's gimbal (a hanging arm on a T-pose rig, where the shoulder's
   * abduction is 90 degrees from rest) two of the angles turn about one axis,
   * so nearly equal rotations have far apart triples, and a difference or blend
   * taken per angle swings the bone through poses neither side holds.
   * Differences and blends are therefore taken on the rotation, and the result
   * is lowered to angles once.
   *
   * `rotation` is {@link prepareJointToQuaternion} with the rig's axes (a bone's own
   * declaration before the host table, {@link skeletonJointAxes}) and rest
   * frame. `angles` is {@link prepareDecomposeJointRotation} with the same two and the
   * bone's effective range of motion ({@link getConstraint}), so of the
   * equivalent triples it returns the one the range admits best, as the limb
   * fits do. Without a rig both use the default basis with rest-relative angles
   * and the principal chart.
   *
   * That holds for a joint free about all three axes. A hinge or a two-axis
   * joint spans a lower-dimensional set of rotations, which a composed rotation
   * leaves, and its angles have no gimbal inside their range; `ball` tells the
   * two apart so a caller keeps such a joint on its own angles.
   *
   * @param rig The rig the angles are read through; the default basis when
   *   omitted.
   * @returns The forward and inverse maps, by a bone's index.
   */
  export function preparePoseJointCodec(
    rig?: IAutoMoviePoseRig,
  ): IAutoMoviePoseJointCodec.ICodec {
    const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
      rig === undefined
        ? {}
        : AutoMovieEngineKinematics.skeletonJointAxes(
            rig.skeleton,
            rig.jointAxes,
          );
    const declared: (IAutoMovieJointConstraint | null | undefined)[] = [];
    for (const bone of rig?.skeleton.bones ?? [])
      declared[AutoMovieEngineBoneIndex[bone.bone]] = bone.constraint ?? null;
    const codecs: readonly ICodecBone[] = AutoMovieEngineBoneNames.map(
      (bone: AutoMovieHumanoidBone, index: number): ICodecBone => {
        const frame: IAutoMovieRestFrame | undefined = rig?.restFrames?.[bone];
        const constraint: IAutoMovieJointConstraint | null =
          rig === undefined
            ? null
            : AutoMovieEngineKinematics.getConstraint(
                bone,
                declared[index] ?? null,
              );
        return {
          rotation: prepareJointComposer(axes[bone], frame),
          angles: prepareJointReader(
            axes[bone],
            frame,
            rig === undefined ? undefined : { bone, constraint },
          ),
          ball:
            constraint === null ||
            (mobile(constraint.flexion) &&
              mobile(constraint.abduction) &&
              mobile(constraint.twist)),
        };
      },
    );
    return {
      rotation: (
        bone: number,
        angles: readonly [number, number, number],
      ): IAutoMovieQuaternion =>
        codecs[bone]!.rotation({
          flexion: angles[0],
          abduction: angles[1],
          twist: angles[2],
        }),
      angles: (
        bone: number,
        rotation: IAutoMovieQuaternion,
      ): [number, number, number] => {
        const a: IAutoMovieResolvedJointAngles =
          codecs[bone]!.angles(rotation);
        return [a.flexion, a.abduction, a.twist];
      },
      ball: (bone: number): boolean => codecs[bone]!.ball,
    };
  }

  /**
   * Fresh clinical tuples by bone index, LAST duplicate wins. Null angles keep
   * their clinical-zero reading. The caller owns the table and tuples; nothing
   * is retained.
   *
   * @param pose The actual pose whose joint channels are read.
   * @returns Fresh indexed clinical-degree tuples.
   */
  export function indexPoseJoints(
    pose: IAutoMoviePose,
  ): ([number, number, number] | undefined)[] {
    const table: ([number, number, number] | undefined)[] = [];
    for (const joint of pose.joints)
      table[AutoMovieEngineBoneIndex[joint.bone]] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return table;
  }

  /**
   * The yaw and pitch, in degrees, that aim from `from` at `to` for an actor
   * facing `facingDeg` about +Y: the angles a head, an eye or a camera turns
   * through to look at a target.
   *
   * The world direction is rotated by `-facingDeg` into the actor's frame. Yaw
   * is `atan2(localX, localZ)` in `[-180, 180]`, where 0 is straight ahead and
   * +90 is the actor's left, the direction-target convention. Pitch is
   * `atan2(dy, horizontal)` in `[-90, 90]`, positive up. A target on `from` has
   * no direction and answers `{ yawDeg: 0, pitchDeg: 0 }`. The caller maps the
   * pair onto a rig, such as a head's twist and flexion or a camera's pan and
   * tilt. Heading is periodic modulo 360 degrees. Finite coordinates are
   * uniformly rescaled when differences overflow or heading rotation risks
   * overflow or subnormal precision loss; angles depend on direction rather
   * than distance.
   *
   * @param from Eye or lens position in world metres.
   * @param to Target position in world metres.
   * @param facingDeg Actor heading about +Y in degrees; 0 faces +Z and 90 faces
   *   +X.
   */
  export function aimYawPitch(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    facingDeg: number,
  ): IAutoMovieYawPitch {
    let dx: number = to.x - from.x;
    let dy: number = to.y - from.y;
    let dz: number = to.z - from.z;
    if (dx === 0 && dy === 0 && dz === 0) return { yawDeg: 0, pitchDeg: 0 };
    // A component difference can overflow only past half the largest double;
    // the endpoints are then read on their common scale.
    const extent: number = Math.max(
      Math.abs(from.x),
      Math.abs(from.y),
      Math.abs(from.z),
      Math.abs(to.x),
      Math.abs(to.y),
      Math.abs(to.z),
    );
    if (extent > Number.MAX_VALUE / 2) {
      const scale: number = Math.max(
        Math.abs(from.x),
        Math.abs(from.y),
        Math.abs(from.z),
        Math.abs(to.x),
        Math.abs(to.y),
        Math.abs(to.z),
      );
      dx = to.x / scale - from.x / scale;
      dy = to.y / scale - from.y / scale;
      dz = to.z / scale - from.z / scale;
    }
    const magnitude: number = Math.max(
      Math.abs(dx),
      Math.abs(dy),
      Math.abs(dz),
    );
    if (magnitude > Number.MAX_VALUE / 4 || magnitude < 2 ** -511) {
      dx /= magnitude;
      dy /= magnitude;
      dz /= magnitude;
    }

    const facing: number = ((facingDeg % 360) * Math.PI) / 180;
    const cos: number = Math.cos(facing);
    const sin: number = Math.sin(facing);
    // rotate the world direction by -facing into the actor's local frame
    const localX: number = dx * cos - dz * sin;
    const localZ: number = dx * sin + dz * cos;
    const horizontal: number = Math.hypot(localX, localZ);
    return {
      yawDeg: (Math.atan2(localX, localZ) * 180) / Math.PI,
      pitchDeg: (Math.atan2(dy, horizontal) * 180) / Math.PI,
    };
  }

  /**
   * The second Euler chart of a joint rotation, in rest-relative (rig) degrees:
   * the other triple that composes to the same rotation.
   *
   * A distal twist composes `Ry(a)·Rx(f)·Rz(t)`, whose second chart is `(180 −
   * f, a + 180, t + 180)`; a proximal twist composes `Rz(t)·Ry(a)·Rx(f)`, whose
   * second chart is `(f + 180, 180 − a, t + 180)`. A left-handed basis is
   * extracted against `−twist`, so its twist takes `−180` where a right-handed
   * one takes `+180`, the same rotation by a full turn. No angle is wrapped:
   * the caller chooses the full-turn alias it needs.
   *
   * @param rig The rest-relative angles of one chart, degrees.
   * @param placement Where the basis places the twist; absent means proximal.
   * @param handed `1` for a right-handed basis (`flexion × abduction =
   *   +twist`), `-1` for a left-handed one.
   * @returns The other chart's rest-relative angles, degrees.
   */
  export function alternateRigJointAngles(
    rig: IAutoMovieResolvedJointAngles,
    placement: AutoMovieJointTwistPlacement | undefined,
    handed: 1 | -1,
  ): IAutoMovieResolvedJointAngles {
    return {
      flexion: placement === "distal" ? 180 - rig.flexion : rig.flexion + 180,
      abduction:
        placement === "distal" ? rig.abduction + 180 : 180 - rig.abduction,
      twist: rig.twist + 180 * handed,
    };
  }

  /**
   * Prepare the swivels a joint's three-angle box provably refuses: for a joint whose
   * bone-local rotation is a fixed rotation turned about a fixed axis by the
   * swivel (the chain root of `hingedArmSwivel.pose`), a test of whether every
   * swivel from `low` to `high` degrees reads past the joint's box in both of
   * the charts `prepareDecomposeJointRotation` chooses between, so that
   * `prepareJointRomOvershoot` scores each of them above zero.
   *
   * A rotation turned about a fixed axis by `ψ` has a matrix whose every entry
   * is `a + b cos ψ + c sin ψ` (Rodrigues' formula between two fixed
   * rotations), so every entry the decomposition reads is such a sinusoid,
   * fitted exactly from the rotation at 0, 90 and 180 degrees. Each clinical
   * bound is then a sinusoid's sign, in either chart the decomposition reads
   * (`swivelJointReadings.bounds`). Where one such sinusoid exceeds `MARGIN`,
   * its exact roots bound an arc of swivels (`φ ± acos((MARGIN - a) / R)`), and
   * a reading is refused on the union of its axes' arcs. An abduction ceiling
   * that rises with flexion (`prepareAbductionRange`) couples two axes, so its
   * abduction is refused only past the highest ceiling the coupling reaches,
   * which bounds it at every flexion (`swivelJointReadings.interval`). A swing
   * cone (`swingDeg`) couples flexion and abduction too, so no arc of one
   * sinusoid bounds it: each one-degree piece of the turn the axes leave is
   * refused in a chart where the cone's closed-form bound over the piece
   * certainly exceeds it by `MARGIN` (`swivelJointReadings.coneExceeded`). The
   * arcs are `boxRefusedArcs`'s.
   *
   * Every refusal is certain. A sinusoid above `MARGIN` puts its angle past the
   * bound by more than `MARGIN` radians, the joints' tolerance
   * (`AutoMovieEngineRomTolerance`, about 1.7e-4), far beyond the rounding of
   * the fit, of the arc's ends and of the decomposition itself (near 1e-15);
   * and an outer angle's vector is then longer than `MARGIN`, past the gimbal
   * band (`sqrt(ε)`, 1.5e-8) inside which the decomposition pins that angle
   * instead. A joint gated by swing and twist, which the box does not score, is
   * read by its range instead (`swingTwistExcludedSwivels`) when the frame the
   * overshoot reads it in is given, and refuses nothing otherwise; an axis
   * without an interval, an outer interval wider than a half turn (whose
   * refusal is an intersection, not a union, of two arcs) and a middle interval
   * met twice by the half turn the middle angle covers refuse nothing, so the
   * test only ever says less than the box would.
   *
   * @param props The joint.
   * @returns The reader of its rotation by swivel: whether every swivel in
   *   `[low, high]`, degrees, is refused; a joint with nothing to refuse refuses
   *   no swivel.
   */
  export function prepareBoxExcludedSwivels(
    props: ISwivelJoint,
  ): (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => (low: number, high: number) => boolean {
    const constraint: IAutoMovieJointConstraint | null = props.constraint;
    if (constraint === null)
      return (): ((low: number, high: number) => boolean) => (): boolean =>
        false;
    if (constraint.swingTwist !== undefined && constraint.swingTwist !== null) {
      const joint: IAutoMovieJointRotationFrame | undefined = props.joint;
      return joint === undefined
        ? (): ((low: number, high: number) => boolean) => (): boolean => false
        : prepareSwingTwistExcludedSwivels({
            basis: props.basis,
            frame: props.frame,
            constraint,
            joint,
          });
    }

    // Each chart's refused arcs (`prepareBoxRefusedArcs`), built once and read by
    // every test of the sweep: a swivel is refused where both charts refuse it.
    const refused: ReturnType<typeof prepareBoxRefusedArcs> =
      prepareBoxRefusedArcs(props);
    return (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ): ((low: number, high: number) => boolean) => {
      const [principal, alternate]: [
        IAutoMovieSwivelArcs.IArc[] | "all",
        IAutoMovieSwivelArcs.IArc[] | "all",
      ] = refused(rotation);
      const principalCovers: (low: number, high: number) => boolean =
        AutoMovieEngineSwivelArcs.prepareCovers(principal);
      const alternateCovers: (low: number, high: number) => boolean =
        AutoMovieEngineSwivelArcs.prepareCovers(alternate);
      return (low: number, high: number): boolean =>
        principalCovers(low, high) && alternateCovers(low, high);
    };
  }

  /** A joint whose swivels are read, without its rotation by swivel. */
  export type ISwivelJoint = Omit<
    IAutoMovieBoxExcludedSwivels.IProps,
    "rotation"
  >;

  /**
   * Prepare the swivels at which each limit of a joint's three-angle box is least
   * violated, for a joint whose bone-local rotation is a fixed rotation turned
   * about a fixed axis by the swivel (the chain root of
   * `hingedArmSwivel.pose`).
   *
   * Each clinical bound, in either chart the decomposition reads, is the sign
   * of a sinusoid of the swivel (`swivelJointReadings.bounds`; Tolani, Goswami
   * and Badler 2000, section 3.2.3: a joint limit maps to a sinusoid of the
   * swivel angle), positive past the bound and growing with the angle's
   * distance past it. Where no swivel is legal, every limit some swivel
   * violates is least violated at its sinusoid's least value, in closed form
   * (`swivelArcs.least`), so these swivels are where a search for the least
   * overshoot starts. They are candidates, not the answer: an outer angle's
   * sinusoid is its vector's length times the sine of its excess, and two
   * limits violated together are least where their sum is, which the caller's
   * own score decides. A bound that no swivel violates, or a constant one,
   * gives no swivel. An abduction ceiling that rises with flexion is read at
   * the highest ceiling the coupling reaches (`swivelJointReadings.interval`),
   * and a swing cone at the swivel where the joint's twist axis turns least
   * from rest, the greatest `cos f · cos a` (`swivelJointReadings.cone`).
   *
   * @param props The joint; `joint` is not read.
   * @returns The reader of its rotation by swivel: the swivels, degrees, the
   *   cone's and at most one a bound in each chart; null for an unconstrained
   *   joint or one gated by swing and twist, whose range the box does not read.
   */
  export function prepareBoxLeastSwivels(
    props: ISwivelJoint,
  ): (rotation: (swivel: number) => IAutoMovieQuaternion) => number[] | null {
    const constraint: IAutoMovieJointConstraint | null = props.constraint;
    if (
      constraint === null ||
      (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
    )
      return (): null => null;

    // Each axis's interval, in both charts' order.
    const ranges: readonly ISwivelRange[] =
      AutoMovieEngineSwivelJointReadings.AXES.flatMap(
        (axis: AutoMovieEngineSwivelJointReadings.Axis): ISwivelRange[] => {
          const range: IAutoMovieAngleRange | null =
            AutoMovieEngineSwivelJointReadings.interval(constraint, axis);
          return range === null
            ? []
            : [
                {
                  axis,
                  rig: AutoMovieEngineSwivelJointReadings.rig(
                    range,
                    props.frame?.[axis],
                  ),
                },
              ];
        },
      );
    const readOf: (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ) => ISwivelReading = AutoMovieEngineSwivelJointReadings.prepareOf(
      props.basis,
    );
    const coneOf: (
      reading: ISwivelReading,
    ) => AutoMovieEngineSwivelJointReadings.ICone | null =
      AutoMovieEngineSwivelJointReadings.prepareCone(constraint, props.frame);
    const bounders: readonly {
      axis: AutoMovieEngineSwivelJointReadings.Axis;
      bounds: (
        source: ISwivelReading[AutoMovieEngineSwivelJointReadings.Axis],
      ) => IAutoMovieSwivelArcs.ISinusoid[];
    }[] = [false, true].flatMap((alternate: boolean) =>
      ranges.map(({ axis, rig }: ISwivelRange) => ({
        axis,
        bounds: AutoMovieEngineSwivelJointReadings.prepareBounds(
          rig,
          alternate,
        ),
      })),
    );
    return (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ): number[] | null => {
      const reading: ISwivelReading = readOf(rotation);
      const swivels: number[] = [];
    // The cone is least where the twist axis turns least from rest, the
    // greatest `cos f cos a`, the outer angle's vector `x`.
      const cone: AutoMovieEngineSwivelJointReadings.ICone | null =
      coneOf(reading);
      if (cone !== null) {
        const least: number | null = AutoMovieEngineSwivelArcs.least(
          AutoMovieEngineSwivelArcs.scaled(cone.outer, -1),
        );
        if (least !== null) swivels.push(least);
      }
      for (const { axis, bounds } of bounders)
      for (const bound of bounds(reading[axis])) {
        if (!swivelViolated(bound)) continue;
        const least: number | null = AutoMovieEngineSwivelArcs.least(bound);
        if (least !== null) swivels.push(least);
      }
      return swivels;
    };
  }

  /**
   * The squared distance of one joint's clinical angles from the anatomical
   * neutral, `flexion² + abduction² + twist²`, in square degrees.
   *
   * All-zero clinical angles are the standing pose the ROM table is written
   * about, so a smaller value is less articulation. {@link prepareReachPose} sums it
   * over the shoulder and elbow as the least-effort tie-break among arm poses
   * whose ROM overshoot is equal. The value is only meaningful for clinical
   * angles; rest-relative angles have a different origin.
   *
   * @param joint Resolved clinical angles in degrees.
   */
  export function clinicalDeviation(
    joint: IAutoMovieResolvedJointAngles,
  ): number {
    return (
      joint.flexion * joint.flexion +
      joint.abduction * joint.abduction +
      joint.twist * joint.twist
    );
  }

  /**
   * One prioritized descent of a digit's fit: a primary residual (where the
   * point goes) met first, and a secondary one (how it is turned, how its
   * joints couple) bettered only in what the primary leaves free, inside the
   * range the projection keeps.
   *
   * Each step is the damped least-squares step of the primary task, h1 =
   * -(J1'J1
   *
   * - Mu I)^-1 J1'r1, plus the secondary task's damped step taken in the
   *   regularized null complement, N = I - (J1'J1 + mu I)^-1 J1'J1. This damped
   *   complement is not an exact null projector; actual primary admission below
   *   keeps the task priority. The direction follows the task-priority inverse
   *   kinematics of Nakamura, Hanafusa and Yoshikawa 1987 ("Task-priority based
   *   redundancy control of robot manipulators", IJRR 6(2):3-15) in the damped
   *   form of Chiaverini 1997 ("Singularity-robust task-priority redundancy
   *   resolution", IEEE TRA 13(3):398-410). A variable standing on a bound its
   *   descent pushes against (the projection undoes a resolution's move along
   *   the negative gradient) is held for the step, the active set of a
   *   projected Newton method (Bertsekas 1982); the gradient is the primary's
   *   while the primary is unmet, so the secondary never holds a joint the
   *   primary needs.
   *
   * A trial is accepted lexicographically: while the primary is unmet, only
   * when it lowers the primary; once met (within the effector's motion for one
   * resolution step of every joint, `tolerance`), when it keeps the primary met
   * and lowers the secondary. The damping follows Levenberg-Marquardt with
   * Nielsen's update at its bounds (Madsen, Nielsen and Tingleff 2004,
   * Algorithm 3.16, tau = 1e-3): a third on an accepted step, a doubling growth
   * on a rejected one, so the steps shrink until the descent stops, when the
   * step it would take moves no variable by more than `step`. Once the primary
   * is met, a rejected secondary step is first backtracked by halves under the
   * same projected acceptance, down to that original resolution. This admits a
   * feasible shorter step despite the damped complement's primary leakage.
   * Finite differences keep two task probes per variable; a separable clipped
   * coordinate uses its actual feasible span instead of dividing by 2*step,
   * which would halve a derivative at a range end. Interior and coupled
   * projections retain their existing central denominator. Residual, projection
   * and tolerance callbacks are pure functions of their supplied values
   * throughout this synchronous descent, as the finite-difference and damping
   * law require. Rejected damping trials keep the accepted point, Jacobians and
   * active set unchanged; only acceptance rebuilds linearization. A satisfied
   * primary with zero squared secondary cannot admit any strictly improving
   * trial and returns immediately. With no variables, the projected point and
   * empty-column primary Jacobian are the only possible result.
   *
   * @param n The count of the variables.
   * @param props The residuals, the projection, the resolution and the primary's
   *   tolerance.
   * @returns The reader of the start: the variables where the descent stops,
   *   projected.
   */
  export function prepareFitDigitDescent(
    n: number,
    props: Omit<IAutoMovieFitDigitDescent.IProps, "start">,
  ): (start: readonly number[]) => number[] {
    const { read, project, step, tolerance, jacobian } = props;
    const descend: ReturnType<typeof prepareDescendDigitTasks> =
      prepareDescendDigitTasks(n, project, step);
    return (start: readonly number[]): number[] =>
      descend({
        start,
        read,
        tolerance,
        ...(jacobian ? { jacobian } : {}),
      }).values;
  }

  /**
   * Prepare a digit fit using its clinical joints within range of motion.
   *
   * The point goal takes priority over optional normal alignment and the
   * middle-to-distal flexion ratio. With a normal and `plane`, plane
   * distance and normal alignment take priority over position in the plane.
   * The normal error measures the chord between the two unit directions.
   * Normal and ratio errors use the effector offset length as their lever.
   *
   * The descent starts from the posed digit. It tries the middle of the ranges
   * when the first solve misses its primary tolerance or satisfies a point
   * goal with the normal facing away. If the same problem persists, a
   * projected coordinate step can give the descent a better starting pose.
   * Each trial is projected before measurement. Independent clinical intervals
   * use analytic world columns from the accepted trial's forward kinematics.
   * Coupled projections and unverified conventions use feasible differences.
   *
   * Supply a rig prepared from the same skeleton and clinical convention to
   * reuse its forward kinematics. An optional positive `rate`, in degrees
   * per metre, eases the positional goal near full extension. The returned
   * residual measures distance from the original point or plane in metres.
   *
   * @param input The fixed rig, joint list and effector.
   * @returns The reader of a current pose and a world goal.
   * @throws {Error} If the joint list is empty, the rate is nonpositive,
   *   or a required bone cannot be resolved.
   */
  export function prepareFitDigitToTarget(
    input: IDigitFit,
  ): (
    posed: IAutoMoviePose,
    target: IAutoMovieVector3,
    normal?: IAutoMovieVector3,
    plane?: boolean,
  ) => IAutoMovieFitDigitToTarget.IResult {
    if (input.bones.length === 0)
      throw new Error("A digit fit needs the digit's joints");
    if (input.rate !== undefined && input.rate <= 0)
      throw new Error("A digit fit's rate must be positive");
    const { skeleton, rig, rate } = input;
    const effector: IAutoMovieFitDigitToTarget.IInputEffector = {
      bone: input.effector.bone,
      point: { ...input.effector.point },
      normal: { ...input.effector.normal },
    };
    const effectorIndex: number = AutoMovieEngineBoneIndex[effector.bone];
    const records: (IAutoMovieBone | undefined)[] = [];
    let separable: boolean = true;
    for (const record of skeleton.bones) {
      const index: number = AutoMovieEngineBoneIndex[record.bone];
      if (records[index] === undefined) records[index] = record;
      else separable = false;
    }
    const coupling: number | null =
      input.bones.length < 3 ? null : (input.coupling ?? null);

    // The digit's joints in order, each with its free axes' places among the
    // variables and its effective constraint.
    const variables: IDigitVariable[] = [];
    const claimed: boolean[] = [];
    const links: readonly IDigitLink[] = input.bones.map(
      (bone: AutoMovieHumanoidBone, link: number): IDigitLink => {
        const index: number = AutoMovieEngineBoneIndex[bone];
        const found: IAutoMovieBone | undefined = records[index];
        const constraint: IAutoMovieJointConstraint | null =
          AutoMovieEngineKinematics.getConstraint(
            bone,
            found?.constraint ?? null,
          );
        separable &&=
          claimed[index] !== true &&
          (constraint?.swingDeg ?? null) === null &&
          (constraint?.swingTwist ?? null) === null &&
          (constraint?.abductionFlexed ?? null) === null;
        claimed[index] = true;
        const from: number = variables.length;
        for (const axis of DIGIT_AXES)
          if (constraint === null || constraint[axis] !== null)
            variables.push({
              index,
              link,
              axis,
              range: constraint?.[axis] ?? null,
            });
        return {
          bone,
          index,
          from,
          to: variables.length,
          constraint,
        };
      },
    );
    const length: number = AutoMovieEngineVector3.length(effector.point);
    const axesOf: readonly IDigitAxisReader[] | undefined = separable
      ? prepareDigitAxes(input, links, variables, records, effectorIndex)
      : undefined;
    const clamps: readonly IClamp[] | undefined =
      axesOf === undefined
        ? links.map(({ bone, constraint }: IDigitLink): IClamp =>
            prepareConstraintClamp(
              bone,
              constraint,
              (): IAutoMovieJointRotationFrame | undefined =>
                (constraint?.swingTwist ?? null) === null
                  ? undefined
                  : AutoMovieEngineSwingTwistRange.of(bone, skeleton),
            ),
          )
        : undefined;
    const requested: readonly AutoMovieHumanoidBone[] =
      rate === undefined && axesOf === undefined
        ? [effector.bone]
        : [
            ...links.map(
              (link: IDigitLink): AutoMovieHumanoidBone => link.bone,
            ),
            effector.bone,
          ];
    const raw:
      | ((pose: IAutoMoviePose) => IAutoMovieResolvedBone[])
      | undefined =
      rig === undefined
        ? AutoMovieEngineKinematics.prepareResolvePose(
            skeleton,
            input.jointAxes,
            input.restFrames,
            input.topology ??
              AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
            requested,
          )
        : undefined;
    const soften: ReturnType<typeof prepareSoftTarget> | undefined =
      rate === undefined ? undefined : prepareSoftTarget(links, length, rate);
    const pointColumns:
      | ReturnType<typeof AutoMovieEngineJacobian.preparePoint>
      | undefined =
      axesOf === undefined || axesOf.length === 0
        ? undefined
        : AutoMovieEngineJacobian.preparePoint({});
    const directionColumns:
      | ReturnType<typeof AutoMovieEngineJacobian.prepareDirection>
      | undefined =
      pointColumns === undefined || length === 0
        ? undefined
        : AutoMovieEngineJacobian.prepareDirection({});
    const couplingScale: number =
      coupling === null ? 0 : length * AutoMovieEngineQuaternion.DEG2RAD;
    const couplingRow: readonly number[] | undefined =
      coupling === null || pointColumns === undefined
        ? undefined
        : variables.map((v: IDigitVariable): number =>
            v.axis !== "flexion"
              ? 0
              : (v.link === 2 ? 1 : v.link === 1 ? -coupling : 0) *
                couplingScale,
          );
    const placeEffector: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal
    > =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
        effector,
      );

    // The digit's joints for a vector of variables, projected into the range.
    function joints(x: readonly number[]): IAutoMovieJointPose[] {
      return links.map((link: IDigitLink, i: number): IAutoMovieJointPose => {
        const joint: IAutoMovieJointPose = {
          bone: link.bone,
          flexion: null,
          abduction: null,
          twist: null,
        };
        for (let i: number = link.from; i < link.to; ++i)
          joint[variables[i]!.axis] = x[i]!;
        return clamps?.[i]?.(joint) ?? joint;
      });
    }

    // The variables' values of the digit's joints, in their own order.
    function values(list: readonly IAutoMovieJointPose[]): number[] {
      return variables.map(
        (v: IDigitVariable): number => list[v.link]![v.axis] ?? 0,
      );
    }
    function couplingResidual(list: readonly IAutoMovieJointPose[]): number {
      const middle: number = list[1]!.flexion ?? 0;
      const distal: number = list[2]!.flexion ?? 0;
      return (distal - coupling! * middle) * couplingScale;
    }
    function project(x: readonly number[]): number[] {
      return axesOf === undefined
        ? values(joints(x))
        : variables.map(({ range }: IDigitVariable, i: number): number => {
            const value: number = x[i]!;
            if (range === null) return value;
            return value < range.min
              ? range.min
              : value > range.max
                ? range.max
                : value;
          });
    }

    // The middle of every range, a second start for a folded digit.
    const middles: readonly number[] = variables.map(
      (v: IDigitVariable): number =>
        v.range === null ? 0 : (v.range.min + v.range.max) / 2,
    );
    const descendFrom: ReturnType<typeof prepareDescendDigitTasks> =
      prepareDescendDigitTasks(
        variables.length,
        project,
        AutoMovieEngineRomTolerance,
      );

    // The effector's motion for one resolution step of every joint: the
    // nearest the point can be put, so the primary counts as met within it.
    const tolerance: IAutoMovieFitDigitDescent.IProps["tolerance"] = (
      _x: readonly number[],
      J1: readonly (readonly number[])[],
    ): number =>
      variables.reduce(
        (sum: number, _v: IDigitVariable, i: number): number =>
          sum +
          Math.hypot(...J1.map((row: readonly number[]): number => row[i]!)) *
            AutoMovieEngineRomTolerance,
        0,
      );
    return (
      posed: IAutoMoviePose,
      point: IAutoMovieVector3,
      normal?: IAutoMovieVector3,
      plane?: boolean,
    ): IAutoMovieFitDigitToTarget.IResult => {
      // A rate's first source FK also owns the later probe baseline. Complete
      // candidate edits override every claimed bone by the same last-record law.
      const source:
        | IAutoMovieSkeletonPoseResolution.IOverlayReader
        | undefined =
        rig === undefined || rate === undefined
          ? undefined
          : rig.preparePose(posed, requested);
      const target: IAutoMovieVector3 =
        soften === undefined
          ? point
          : soften(
              source === undefined
                ? indexResolvedBones(raw!(posed))
                : source.resolveMap([]),
            )(point);

      // A full-source baseline needs no second non-digit prefix.
      const first: (IAutoMovieJointPose | undefined)[] = [];
      const others: IAutoMovieJointPose[] = [];
      for (const joint of posed.joints) {
        const index: number = AutoMovieEngineBoneIndex[joint.bone];
        if (claimed[index] === true) {
          if (first[index] === undefined) first[index] = joint;
        } else if (source === undefined) others.push(joint);
      }
      const baseline:
        | IAutoMovieSkeletonPoseResolution.IOverlayReader
        | undefined =
        source ?? rig?.preparePose({ ...posed, joints: others }, requested);

      function resolve(
        list: readonly IAutoMovieJointPose[],
      ): IAutoMovieResolvedBones {
        return baseline === undefined
          ? indexResolvedBones(raw!({ ...posed, joints: [...others, ...list] }))
          : baseline.resolveMap(list);
      }
      function place(frames: IAutoMovieResolvedBones): IDigitFrame {
        const resolved: IAutoMovieResolvedBone | undefined =
          frames[effectorIndex];
        if (resolved === undefined)
          throw new Error(`A digit fit cannot resolve ${effector.bone}`);
        return placeEffector(resolved);
      }

      // The primary residual, metres: where the effector is less the target.
      // The facing chord and the coupling arc use the distal lever, in metres.
      const targetNormal: IAutoMovieVector3 | undefined =
        normal === undefined
          ? undefined
          : AutoMovieEngineVector3.normalize(normal);
      // A face contact (`plane`) asks the plane and the normal first and the
      // place within the plane second; otherwise the point is first and the
      // normal second.
      const face: IAutoMovieVector3 | undefined =
        plane === true ? targetNormal : undefined;
      const normalScale: number =
        targetNormal === undefined ||
        (targetNormal.x === 0 && targetNormal.y === 0 && targetNormal.z === 0)
          ? 0
          : length;
      function normalRows(v: IAutoMovieVector3): number[] {
        return [v.x * normalScale, v.y * normalScale, v.z * normalScale];
      }
      function facingResidual(direction: IAutoMovieVector3): number[] {
        // Drake a09e1934c7ef (BSD-3-Clause), multibody/inverse_kinematics/
        // angle_between_vectors_cost.cc, uses 1 - cos(theta). The squared
        // unit chord gives twice that cost and increases with the principal
        // angle through pi. Its Jacobian is the transported normal's
        // derivative scaled by the lever, with no singular angular factors.
        return normalRows(
          AutoMovieEngineVector3.subtract(direction, targetNormal!),
        );
      }
      function tasks(
        frame: IDigitFrame,
        list: readonly IAutoMovieJointPose[],
      ): IDigitTaskDescentReading {
        const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          frame.point,
          target,
        );
        const along: number =
          face === undefined ? 0 : AutoMovieEngineVector3.dot(off, face);
        const secondary: number[] = [];
        if (face !== undefined) {
          const within: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
            off,
            face,
            -along,
          );
          secondary.push(within.x, within.y, within.z);
        } else if (targetNormal !== undefined)
          secondary.push(...facingResidual(frame.normal));
        if (coupling !== null) secondary.push(couplingResidual(list));
        return {
          primary:
            face === undefined
              ? [off.x, off.y, off.z]
              : [along, ...facingResidual(frame.normal)],
          secondary,
        };
      }
      function read(x: readonly number[]): IDigitTaskDescentReading {
        const list: IAutoMovieJointPose[] = joints(x);
        const frames: IAutoMovieResolvedBones = resolve(list);
        const frame: IDigitFrame = place(frames);
        const reading: IDigitTaskDescentReading = tasks(frame, list);
        if (axesOf !== undefined && pointColumns !== undefined)
          reading.jacobian = (): number[][] =>
            jacobian(axesOf, list, frames, frame);
        return reading;
      }
      function jacobian(
        readAxes: readonly IDigitAxisReader[],
        list: readonly IAutoMovieJointPose[],
        frames: IAutoMovieResolvedBones,
        frame: IDigitFrame,
      ): number[][] {
        const axes: AutoMovieEngineJacobian.IVariable[] = readAxes.map(
          (read: IDigitAxisReader): AutoMovieEngineJacobian.IVariable =>
            read(list, frames),
        );
        const directions: IAutoMovieVector3[] | undefined =
          normalScale === 0 ? undefined : directionColumns!(axes, frame.normal);
        const columns: number[][] = pointColumns!(axes, frame.point).map(
          (column: IAutoMovieVector3, i: number): number[] => {
            if (targetNormal === undefined)
              return [column.x, column.y, column.z];
            const normal: number[] =
              directions === undefined ? [0, 0, 0] : normalRows(directions[i]!);
            if (face !== undefined) {
              const along: number = AutoMovieEngineVector3.dot(column, face);
              const within: IAutoMovieVector3 =
                AutoMovieEngineVector3.addScaled(column, face, -along);
              return [
                along,
                ...normal,
                within.x,
                within.y,
                within.z,
              ];
            }
            return [column.x, column.y, column.z, ...normal];
          },
        );
        const rows: number[][] = columns[0]!.map(
          (_value: number, row: number): number[] =>
            columns.map((column: number[]): number => column[row]!),
        );
        if (couplingRow !== undefined) rows.push([...couplingRow]);
        return rows;
      }
      const seed: number[] = variables.map(
        (v: IDigitVariable): number => first[v.index]?.[v.axis] ?? 0,
      );
      function descend(start: readonly number[]): IDigitTaskDescentResult {
        return descendFrom({
          start,
          read,
          tolerance,
          secondaryAfterPrimary: face !== undefined,
        });
      }

      // Continuation starts from the posed angles and preserves their basin
      // while it serves the goal. The middle of the ranges gives the solver
      // a second start when the first basin misses its primary task.
      const continued: IDigitTaskDescentResult = descend(seed);
      const continuedReach: number = Math.hypot(...continued.primary);
      const primaryTolerance: number = tolerance(
        continued.values,
        continued.primaryJacobian,
      );
      let x: number[] = continued.values;
      let reach: number = continuedReach;
      if (continuedReach > primaryTolerance) {
        const restarted: IDigitTaskDescentResult = descend(middles);
        const restartedReach: number = Math.hypot(...restarted.primary);
        if (restartedReach < reach) {
          x = restarted.values;
          reach = restartedReach;
        }
      }

      let fitted: IAutoMovieJointPose[] = joints(x);
      let shown: IDigitFrame = place(resolve(fitted));
      if (
        variables.length !== 0 &&
        normalScale !== 0 &&
        (face === undefined
          ? reach <= primaryTolerance
          : reach > primaryTolerance) &&
        AutoMovieEngineVector3.dot(shown.normal, targetNormal!) < 0
      ) {
        let secondary: number = Math.hypot(...tasks(shown, fitted).secondary);
        function consider(candidate: number[]): void {
          const list: IAutoMovieJointPose[] = joints(candidate);
          const frame: IDigitFrame = place(resolve(list));
          const reading: IDigitTaskDescentReading = tasks(frame, list);
          const primary: number = Math.hypot(...reading.primary);
          const other: number = Math.hypot(...reading.secondary);
          const improves: boolean =
            face !== undefined && reach > primaryTolerance
              ? primary < reach
              : primary <= primaryTolerance && other < secondary;
          if (!improves) return;
          x = candidate;
          fitted = list;
          shown = frame;
          reach = primary;
          secondary = other;
        }

        if (face === undefined && continuedReach <= primaryTolerance) {
          const middle: number[] = project(middles);
          if (
            middle.some((value: number, i: number): boolean => value !== x[i])
          )
            consider(descend(middles).values);
        }
        if (AutoMovieEngineVector3.dot(shown.normal, targetNormal!) < 0) {
          // At an antipode the chord is maximal but its gradient is zero,
          // and the range middle can share that same stationary point. Poll
          // the signed coordinate directions of Kolda, Lewis and Torczon
          // (2003, sections 1.1 and 8.1, doi:10.1137/S003614450242889).
          // For a hinge that moves the normal, the squared chord varies as
          // a constant plus a multiple of cosine from antipodal alignment.
          // A quarter turn reaches its steepest slope. Projection allows a
          // shorter feasible step at a joint bound.
          const start: readonly number[] = x;
          for (let i: number = 0; i < start.length; ++i)
            for (const turn of [-90, 90]) {
              const probe: number[] = [...start];
              probe[i] = probe[i]! + turn;
              const feasible: number[] = project(probe);
              if (
                feasible.some(
                  (value: number, j: number): boolean => value !== start[j],
                )
              )
                consider(feasible);
            }
          if (x !== start) consider(descend(x).values);
        }
      }
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        shown.point,
        point,
      );
      return {
        joints: fitted,
        point: shown.point,
        normal: shown.normal,
        residual:
          face === undefined
            ? AutoMovieEngineVector3.length(left)
            : Math.abs(AutoMovieEngineVector3.dot(left, face)),
      };
    };
  }

  /** What a digit's fit is fixed to: all but the pose and its goal. */
  export type IDigitFit = Omit<
    IAutoMovieFitDigitToTarget.IInput,
    "pose" | "target" | "normal" | "plane"
  >;

  /**
   * Prepare the feasible swivels of a chain's root joint: the intervals of the swivel
   * its limits leave, for a root whose bone-local rotation is a fixed rotation
   * turned about a fixed axis by the swivel (Tolani, Goswami and Badler 2000,
   * section 3.2.3: each joint limit maps to intervals of the swivel angle, and
   * the feasible swivels are their intersection).
   *
   * They are the complement of the arcs the root's range provably refuses: a
   * box's in either chart `prepareDecomposeJointRotation` chooses between, so a
   * swivel either chart admits is feasible (`boxRefusedArcs`), and a
   * swing-twist gate's (`swingTwistRefusedArcs`). Every refusal is certain, so
   * every legal swivel lies in a feasible interval; a feasible interval may
   * still hold swivels the full score refuses, where a limit's analysis says
   * less than the range (a swing region's radius below its greatest, a box axis
   * without an interval). The intervals are closed form but for a swing cone,
   * read per one-degree piece (`boxRefusedArcs`).
   *
   * @param props The root joint.
   * @returns The reader of its rotation by swivel: the disjoint feasible arcs,
   *   degrees, each starting in [0, 360); every swivel when nothing is refused;
   *   none when every swivel is.
   */
  export function prepareHingedSwivelFeasible(
    props: ISwivelJoint,
  ): (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => IAutoMovieSwivelArcs.IArc[] | "all" {
    const constraint: IAutoMovieJointConstraint | null = props.constraint;
    if (constraint === null) return (): "all" => "all";
    if (constraint.swingTwist !== undefined && constraint.swingTwist !== null) {
      const refusedOf: ReturnType<typeof prepareSwingTwistRefusedArcs> =
        prepareSwingTwistRefusedArcs(props);
      return (
        rotation: (swivel: number) => IAutoMovieQuaternion,
      ): IAutoMovieSwivelArcs.IArc[] | "all" => {
        const refused: IAutoMovieSwivelArcs.IArc[] | "all" =
          refusedOf(rotation);
        return refused !== "all" && refused.length === 0
          ? "all"
          : AutoMovieEngineSwivelArcs.complement(refused);
      };
    }
    const boxRefused: ReturnType<typeof prepareBoxRefusedArcs> =
      prepareBoxRefusedArcs(props);
    return (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ): IAutoMovieSwivelArcs.IArc[] | "all" => {
      const [principal, alternate]: [
      IAutoMovieSwivelArcs.IArc[] | "all",
      IAutoMovieSwivelArcs.IArc[] | "all",
    ] = boxRefused(rotation);
      if (
      (principal !== "all" && principal.length === 0) ||
      (alternate !== "all" && alternate.length === 0)
    )
      return "all";
      const feasible: IAutoMovieSwivelArcs.IArc[] | "all" =
      AutoMovieEngineSwivelArcs.union([
        ...AutoMovieEngineSwivelArcs.complement(principal),
        ...AutoMovieEngineSwivelArcs.complement(alternate),
      ]);
    // The union keeps each arc a turn either way too; one copy starts in the
    // turn from 0.
      return feasible === "all"
      ? "all"
      : feasible.filter(
          (arc: IAutoMovieSwivelArcs.IArc): boolean =>
            arc.from >= 0 && arc.from < 360,
        );
    };
  }

  /**
   * Prepare generic rigid FK over typed joints, without a species or
   * humanoid-bone branch.
   *
   * Each link's local frame is its rest composed with its joint's motion
   * (Featherstone 2008, ch. 4): a revolute or continuous joint turns degrees
   * about its axis, a prismatic one slides metres along it, a spherical one
   * turns by its clinical angles, and a fixed one stays. Couplings (URDF mimic,
   * OpenSim coordinate couplers) are resolved before any spatial transform,
   * leaders first; a reversible follower named in a read derives its leader, the
   * last of two followers in the order the caller gave them.
   *
   * @param rig A connected rigid tree of typed joints.
   * @returns An independent prepared reader; later mutation of rig data cannot
   *   rewrite it.
   * @throws {RangeError} For a malformed graph, transform, basis, limit or
   *   coupling (a cycle, a leader that is not a one-axis joint, a table whose
   *   leaders do not increase, a reversible map that cannot be inverted), or
   *   when a read names an absent link, gives a value to a link of another
   *   joint type or violates a limit or a locked axis.
   */
  export function prepareArticulatedRig<Bone extends string>(
    rig: IAutoMovieArticulatedRig<Bone>,
  ): IAutoMovieArticulatedRigReader<Bone> {
    if (rig.bones.length === 0)
      throw new RangeError("An articulated rig needs bones");
    const nodes: IPreparedArticulation<Bone>[] = [];
    // Index admitted names as in Godot's Skeleton3D::find_bone
    // (7c97c297793ce4711679491d34693a5719a79ebe, scene/3d/skeleton_3d.cpp, MIT).
    const slots: Map<Bone, number> = new Map();
    const roots: number[] = [];
    for (const raw of rig.bones) {
      const bone: Bone = raw.bone;
      if (slots.has(bone))
        throw new RangeError("Articulated bone names must be unique");
      const slot: number = nodes.length;
      const parent: Bone | null = raw.parent;
      nodes.push({
        bone,
        parent,
        rest: admitRigidTransform(raw.rest),
        joint: prepareArticulatedJoint(raw.joint, `${rig.id}/${bone}`),
      });
      slots.set(bone, slot);
      if (parent === null) roots.push(slot);
    }
    if (roots.length !== 1)
      throw new RangeError("An articulated rig needs one root");
    const children: number[][] = [];
    for (let slot: number = 0; slot < nodes.length; ++slot) {
      const parent: Bone | null = nodes[slot]!.parent;
      if (parent === null) continue;
      const at: number | undefined = slots.get(parent);
      if (at === undefined)
        throw new RangeError(`Missing articulated parent ${parent}`);
      (children[at] ??= []).push(slot);
    }
    const sheetOrder: number[] = [roots[0]!];
    const parents: number[] = [-1];
    for (let at: number = 0; at < sheetOrder.length; ++at) {
      const branches: readonly number[] | undefined =
        children[sheetOrder[at]!];
      if (branches === undefined) continue;
      for (const child of branches) {
        sheetOrder.push(child);
        parents.push(at);
      }
    }
    if (sheetOrder.length !== nodes.length)
      throw new RangeError("An articulated rig must be connected and acyclic");
    const ordered: readonly IPreparedArticulation<Bone>[] = sheetOrder.map(
      (slot: number): IPreparedArticulation<Bone> => nodes[slot]!,
    );
    // Couplings and travels use the admitted parent-first slots.
    const names: readonly Bone[] = ordered.map(
      (node: IPreparedArticulation<Bone>, at: number): Bone => {
        slots.set(node.bone, at);
        return node.bone;
      },
    );
    const scalar: readonly boolean[] = ordered.map(
      (node: IPreparedArticulation<Bone>): boolean => isScalarJoint(node.joint),
    );
    const { resolution, leaders } = couplingOrder(ordered, slots);
    const holders: number[] = [];
    // An interlock must name a one-axis joint of the rig to be held by.
    for (const at of resolution) {
      const joint: IArticulatedJoint = ordered[at]!.joint;
      if (joint.type === "fixed" || joint.type === "spherical") continue;
      if (joint.interlock === null) continue;
      const by: number = slots.get(joint.interlock.by as Bone) ?? -1;
      if (scalar[by] !== true)
        throw new RangeError(
          `Articulated ${names[at]} is interlocked by ${joint.interlock.by}, no one-axis joint`,
        );
      holders[at] = by;
    }
    const resolveTravels: ITravels = prepareResolveTravels(
      resolution,
      ordered,
      names,
      leaders,
      holders,
    );
    const motions: readonly IArticulatedMove[] = ordered.map(
      (node: IPreparedArticulation<Bone>): IArticulatedMove =>
        prepareArticulatedMotion(node),
    );

    function placeLink(
      k: number,
      parent: Pick<IAutoMovieTransform, "translation" | "rotation">,
      angles: ArticulatedRotation | undefined,
      travel: number | undefined,
    ): IAutoMovieTransform {
      const node = ordered[k]!;
      const motion = motions[k]!(angles, travel);
      const offset = AutoMovieEngineVector3.add(
        node.rest.translation,
        AutoMovieEngineQuaternion.rotateVector(node.rest.rotation, motion.translation),
      );
      const local = AutoMovieEngineQuaternion.multiply(node.rest.rotation, motion.rotation);
      return admitRigidTransform({
        translation: AutoMovieEngineVector3.add(
          parent.translation,
          AutoMovieEngineQuaternion.rotateVector(parent.rotation, offset),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(parent.rotation, local),
        scale: { x: 1, y: 1, z: 1 },
      });
    }

    // A read of some links composes them and their ancestors alone, in the
    // same parent-first order by the same expressions, so each frame is the
    // full read's (ozz's LocalToModelJob converts only the joint range its
    // `from` and `to` name; ozz-animation 744eb9d,
    // include/ozz/animation/runtime/local_to_model_job.h:86-99).
    function demand(
      only?: readonly Bone[],
    ): IAutoMovieArticulatedRigReader.IDemand {
      const needed: boolean[] = ordered.map((): boolean => only === undefined);
      for (const bone of only ?? []) {
        const at: number = slots.get(bone) ?? -1;
        if (at < 0) throw new RangeError(`No articulated bone ${bone}`);
        for (let k: number = at; k >= 0 && !needed[k]!; k = parents[k]!)
          needed[k] = true;
      }
      return {
      read: (
        joints: readonly (ArticulatedRotation | undefined)[] = [],
        root?: IAutoMovieTransform,
        ...given:
          | []
          | [
              travels: readonly (number | undefined)[],
              order: readonly number[],
            ]
      ): readonly (IAutoMovieTransform | undefined)[] => {
        const [travels = [], order = []] = given;
        for (let k: number = 0; k < joints.length; k++)
          if (
            joints[k] !== undefined &&
            ordered[k]?.joint.type !== "spherical"
          )
            throw new RangeError(
              `No spherical articulated bone ${names[k] ?? k}`,
            );
        for (const k of order)
          if (scalar[k] !== true)
            throw new RangeError(`No one-axis articulated bone ${names[k] ?? k}`);
        const values: readonly (number | undefined)[] = resolveTravels(
          travels,
          order,
        );
        const world: (IAutoMovieTransform | undefined)[] = [];
        const origin: IAutoMovieTransform =
          root === undefined
            ? {
                translation: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
                scale: { x: 1, y: 1, z: 1 },
              }
            : admitRigidTransform(root);
        for (let k: number = 0; k < ordered.length; k++) {
          if (!needed[k]!) continue;
          const node: IPreparedArticulation<Bone> = ordered[k]!;
          const parent: IAutoMovieTransform =
            node.parent === null ? origin : world[parents[k]!]!;
          world[k] = placeLink(k, parent, joints[k], values[k]);
        }
        return world;
      },
      };
    }
    function prepareSphericalPath(
      parent: Bone,
      links: readonly Bone[],
    ): IAutoMovieArticulatedRigReader.ISphericalPath | undefined {
      let previous = slots.get(parent) ?? -1;
      if (previous < 0 || links.length === 0) return undefined;
      const path: number[] = [];
      for (const link of links) {
        const row = slots.get(link) ?? -1;
        if (row < 0 || parents[row] !== previous || ordered[row]!.joint.type !== "spherical")
          return undefined;
        path.push(row);
        previous = row;
      }
      const travel = resolveTravels([], []);
      return (frame, angles) => {
        // The previously admitted parent already owns its normalized rotation.
        let placed = { translation: frame.position, rotation: frame.rotation };
        for (const [index, row] of path.entries())
          placed = placeLink(row, placed, angles[index], travel[row]);
        return { position: placed.translation, rotation: placed.rotation };
      };
    }
    return { bones: names, demand, prepareSphericalPath };
  }

  /**
   * Validate a joint-axis basis and return it with unit-length axes, ready for
   * quaternion composition and decomposition.
   *
   * The axes must pass {@link validateJointAxesBasis}: non-zero and mutually
   * orthogonal, with a supported rotation order and compatible twist placement.
   * Otherwise the first issue is thrown as `<path> <expected>`, such as
   * `jointToQuaternion axes.twist must have non-zero length`. The result has
   * unit axes and any declared placement and rotation order; a rig prepares it
   * once and passes the basis to its per-pose readers.
   *
   * @param axes Basis to check; read, never modified.
   * @param path Diagnostic path prefix naming the caller's input.
   * @returns A fresh unit basis.
   */
  export function normalizeJointAxes(
    axes: IAutoMovieJointAxes,
    path: string,
  ): IAutoMovieJointAxes {
    return normalizeClinicalJointAxes(axes, path);
  }

  /**
   * Prepare the arm pose, upper arm and forearm articulation, that brings the
   * `side` hand onto a target in the skeleton's model space: the harness `reach` verb
   * made concrete with analytic hinge geometry and the original bounded swivel
   * search for its clinical range of motion.
   *
   * Segment offsets and the shoulder's rest frame come from the skeleton's rest
   * pose, and {@link prepareHingedArmArticulation} solves the chain: the elbow turns
   * only about its own flexion axis, so its abduction and twist are zero as an
   * elbow's immobile axes require, and the shoulder spends the chain's exact
   * swivel freedom on staying inside the rig's declared range of motion. An
   * unreachable target extends the arm fully toward it, so the hand stops on
   * the reachable shell instead of failing. A target no legal pose reaches
   * still returns the least-overshoot pose, which the shot's ROM gate then
   * reports.
   *
   * The angles are clinical, so `validatePose` can compare them with the ROM
   * table directly. The clinical axes and the rest frame are two halves of one
   * convention: this function applies {@link AutoMovieEngineHumanoidJointAxes}
   * under any axes the arm bones declare ({@link skeletonJointAxes}) and so
   * defaults `restFrames` to the matching
   * {@link AutoMovieEngineHumanoidRestFrame}. Pass a table for a rig with its
   * own rest convention, or `{}` for raw rest-relative angles.
   *
   * Returns `null` when `side` is not `"left"` or `"right"` (the value arrives
   * from runtime calls), when the upper arm, lower arm or hand is missing, when
   * they are not one parent chain (lower arm under upper arm, hand under lower
   * arm), when the chain is not reachable from a root, when the chain is
   * geometrically degenerate, or when {@link armChainFault} finds an elbow that
   * cannot bend the arm.
   *
   * @param skeleton Rig whose arm is solved; read, never modified.
   * @param side Which arm reaches.
   * @param restFrames Per-bone rest frames for the clinical lift; defaults to
   *   `AutoMovieEngineHumanoidRestFrame`.
   * @returns The reader of the point the hand lands on, in the skeleton's model
   *   space.
   */
  export function prepareReachPose(
    skeleton: IAutoMovieSkeleton,
    side: "left" | "right",
    restFrames: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
    > = AutoMovieEngineHumanoidRestFrame,
  ): (target: IAutoMovieVector3) => IAutoMoviePose | null {
    if (side !== "left" && side !== "right") return (): null => null;

    const upperName: AutoMovieHumanoidBone =
      side === "left" ? "leftUpperArm" : "rightUpperArm";
    const lowerName: AutoMovieHumanoidBone =
      side === "left" ? "leftLowerArm" : "rightLowerArm";
    const handName: AutoMovieHumanoidBone =
      side === "left" ? "leftHand" : "rightHand";
    function declared(name: AutoMovieHumanoidBone): IAutoMovieBone | undefined {
      return skeleton.bones.find(
        (bone: IAutoMovieBone): boolean => bone.bone === name,
      );
    }
    const upperBone: IAutoMovieBone | undefined = declared(upperName);
    const lowerBone: IAutoMovieBone | undefined = declared(lowerName);
    const handBone: IAutoMovieBone | undefined = declared(handName);

    // The solve rotates the hand's rest offset in the lower arm's frame and the
    // lower arm's offset in the upper arm's frame, so they must be one chain.
    if (
      upperBone === undefined ||
      lowerBone === undefined ||
      handBone === undefined ||
      lowerBone.parent !== upperName ||
      handBone.parent !== lowerName
    )
      return (): null => null;

    // A rig whose elbow flexion is a roll has no reach shell to solve against.
    // Refused HERE, at the point of use, never at authoring time: the humanoid
    // bone enum is the only vocabulary the surface has, so a retargeted
    // quadruped's front legs legitimately ride the arm chains.
    if (AutoMovieEngineKinematics.armChainFault(skeleton, side) !== null)
      return (): null => null;

    const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
      AutoMovieEngineKinematics.skeletonJointAxes(
        skeleton,
        AutoMovieEngineHumanoidJointAxes,
      );
    const [upper]: IAutoMovieResolvedBone[] =
      AutoMovieEngineKinematics.prepareResolvePose(
        skeleton,
        axes,
        undefined,
        undefined,
        [upperName],
      )({ skeleton: skeleton.id, root: null, joints: [] });
    if (upper === undefined) return (): null => null;

    // Every arm bone is present in the humanoid axis table by construction, and
    // a declaration only replaces an entry.
    const upperAxes: IAutoMovieJointAxes = axes[upperName]!;
    const lowerAxes: IAutoMovieJointAxes = axes[lowerName]!;
    const upperConstraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(upperName, upperBone.constraint);
    const lowerConstraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(lowerName, lowerBone.constraint);
    const upperDomain: IAutoMovieJointRotationDomain = {
      bone: upperName,
      constraint: upperConstraint,
    };
    const lowerDomain: IAutoMovieJointRotationDomain = {
      bone: lowerName,
      constraint: lowerConstraint,
    };

    const readUpper: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles = prepareJointReader(
      upperAxes,
      restFrames[upperName],
      upperDomain,
    );
    const readLower: (
      q: IAutoMovieQuaternion,
    ) => IAutoMovieResolvedJointAngles = prepareJointReader(
      lowerAxes,
      restFrames[lowerName],
      lowerDomain,
    );
    const upperOvershoot: (joint: IAutoMovieJointPose) => number =
      AutoMovieEngineKinematics.prepareJointRomOvershoot(
        upperName,
        upperConstraint,
      );
    const lowerOvershoot: (joint: IAutoMovieJointPose) => number =
      AutoMovieEngineKinematics.prepareJointRomOvershoot(
        lowerName,
        lowerConstraint,
      );
    function jointsOf(
      upperDelta: IAutoMovieQuaternion,
      lowerDelta: IAutoMovieQuaternion,
    ): [IAutoMovieClinicalJoint, IAutoMovieClinicalJoint] {
      return [
        { bone: upperName, ...readUpper(upperDelta) },
        { bone: lowerName, ...readLower(lowerDelta) },
      ];
    }

    // Scored through the same clinical decomposition the result is reported
    // in, so the candidate the solver picks is the candidate `validatePose`
    // will grade.
    function score(
      upperDelta: IAutoMovieQuaternion,
      lowerDelta: IAutoMovieQuaternion,
    ): IReachPoseScoreResult {
      const [upperJoint, lowerJoint]: [
        IAutoMovieClinicalJoint,
        IAutoMovieClinicalJoint,
      ] = jointsOf(upperDelta, lowerDelta);
      return {
        overshoot: upperOvershoot(upperJoint) + lowerOvershoot(lowerJoint),
        deviation:
          AutoMovieEngineKinematics.clinicalDeviation(upperJoint) +
          AutoMovieEngineKinematics.clinicalDeviation(lowerJoint),
      };
    }
    const chain: IAutoMovieHingedArmSwivel.IPrepared =
      AutoMovieEngineHingedArmSwivel.prepare({
        midOffset: lowerBone.rest.translation,
        midRest: lowerBone.rest.rotation,
        endOffset: handBone.rest.translation,
        hinge: lowerAxes.flexion,
      })(upper);
    const solve: IHingedArmSolve =
      AutoMovieEngineKinematics.prepareHingedArmArticulation({});
    return (target: IAutoMovieVector3): IAutoMoviePose | null => {
      const articulation: IAutoMovieHingedArticulation | null = solve({
        prepared: chain.target(target),
        score,
      });
      return articulation === null
        ? null
        : {
            skeleton: skeleton.id,
            root: null,
            joints: jointsOf(articulation.upper, articulation.lower),
          };
    };
  }

  /**
   * Prepare what an impulse does to a standing body's balance: it absorbs it
   * within its base, catches it with capture steps, or falls.
   *
   * The impulse `J` changes the centre of mass's velocity to `v + J / m` and
   * its angular momentum about the centre by `(p - c) × J`. The body is a
   * linear inverted pendulum of length `l` with eigenfrequency `ω0 = sqrt(g /
   * l)`, whose extrapolated centre `ξ = x + v / ω0` must lie within the base of
   * support for the body to stay (Hof, Gazendam and Sinke 2005, J Biomech
   * 38:1-8): inside the support polygon, the body absorbs the push.
   *
   * Outside it, the body steps, the capture point `ξ` diverging from the centre
   * of pressure as the pendulum does, `d(t) = d0 exp(ω0 t)` (the capture point
   * of Pratt, Carff, Drakunov and Goswami 2006, as the stepping literature
   * states it): until the first foot lands, `first` after the impulse, the
   * centre of pressure is held at the base's edge along the lead, so `d0` is
   * the capture point's distance beyond that edge. A foot lands at most `reach`
   * (a leg length, as `stagger` reaches) beyond the last centre of pressure and
   * catches the capture point within its half length, `margin`; one that falls
   * short moves the centre of pressure to its front edge, `reach + margin` on,
   * and leaves the rest to diverge over the next swing, `step`: `d_{k+1} =
   * (d_k
   *
   * - Reach - margin) exp(ω0 step)`. The recurrence shrinks to a catch exactly
   *   when the first landing's distance is below its fixed point `d* = (reach +
   *   margin) a / (a - 1)`, `a = exp(ω0 step)`, the infinite-step capture
   *   distance in the framework of Koolen, de Boer, Rebula, Goswami and Pratt
   *   2012 ("Capturability-based analysis and control of legged locomotion,
   *   Part 1", Int J Robot Res 31(9)); at or past it no number of steps catches
   *   the body and it falls. Both papers are located, not yet read at the
   *   source; the recurrence is derived here from the linear inverted
   *   pendulum's divergence. The steps are laid along the lead from the base's
   *   edge.
   *
   * The bounds are the impulse magnitudes along the push's horizontal direction
   * at which the outcome changes: `m ω0 b` to leave the base, with `b` the
   * distance from the current extrapolated centre to the base's edge along the
   * push, and `m ω0 (e + d* exp(-ω0 first) - lead)` to leave the capture
   * region, with `e` the centre's distance to the base's edge along the push
   * and `lead` the current extrapolated centre's distance from the centre.
   *
   * @param props The body's mass, length, reach, half foot length, step time and
   *   gravity.
   * @returns The reader of the body's state, the impulse, the support and the
   *   first foot's landing: the outcome, the steps and the bounds.
   * @throws {Error} When the mass, the length, the reach or a step time is not
   *   positive, there is no support point, or the gravity is not positive, in
   *   that order, at the read.
   */
  export function prepareResolveAutoMovieBalanceOutcome(
    props: Omit<IAutoMovieResolveBalanceOutcome.IProps, keyof IBalanceMoment>,
  ): (moment: IBalanceMoment) => IAutoMovieResolveBalanceOutcome.IOutcome {
    const { mass, length, reach, step } = props;
    const invalid: boolean =
      mass <= 0 || length <= 0 || reach <= 0 || step <= 0;
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;

    // A pendulum without a positive length and gravity is prepared nowhere: the
    // read refuses it after the body's numbers and the support.
    const swings: boolean = !(length <= 0 || gravity <= 0);
    const w0: number = swings
      ? AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
          length,
          gravity,
        )
      : Number.NaN;
    const extrapolate: (
      com: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
    ) => IAutoMovieVector3 = swings
      ? AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(
          length,
          gravity,
        )
      : (com: IAutoMovieVector3): IAutoMovieVector3 => com;

    // The capture point beyond the base's edge diverges with the centre of
    // pressure held at that edge, `d(t) = d0 exp(ω0 t)`, until the first foot
    // lands; each foot catches it within its reach plus its half length, and
    // one that falls short moves the centre of pressure to its front edge and
    // leaves the rest to diverge over the next swing. The distance any number
    // of steps can catch is the recurrence's fixed point.
    const a: number = Math.exp(w0 * step);
    const caught: number = reach + props.margin;
    const capturable: number = (caught * a) / (a - 1);
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    return (
      moment: IBalanceMoment,
    ): IAutoMovieResolveBalanceOutcome.IOutcome => {
      if (invalid || (moment.first !== undefined && moment.first <= 0))
      throw new Error(
        "The balance outcome needs a positive mass, pendulum length, reach and step time",
      );
      if (moment.support.length === 0)
      throw new Error("The balance outcome needs a support point");
      if (!swings)
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
        length,
        gravity,
      );
      const first: number = moment.first ?? step;
      const diverged: number = Math.exp(w0 * first);
      const converged: number = Math.exp(-w0 * first);
      const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        moment.velocity,
        AutoMovieEngineVector3.scale(moment.impulse, 1 / mass),
      );
      const angular: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(
          moment.at ?? moment.centre,
          moment.centre,
        ),
        moment.impulse,
      );
      const extrapolated: IAutoMovieVector3 = extrapolate(
        moment.centre,
        velocity,
      );
      const hull: IAutoMovieVector3[] = hullOf(moment.support);
      const exit: IExitHull = prepareExit(hull);
      const push: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
        moment.impulse,
      );
      const pushed: number = AutoMovieEngineVector3.length(push);
      const direction: IAutoMovieVector3 =
      pushed > 0
        ? AutoMovieEngineVector3.scale(push, 1 / pushed)
        : { x: 0, y: 0, z: 0 };
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
        moment.centre,
      );

    // The bounds along the push: leaving the base, and leaving every capture.
      const before: IAutoMovieVector3 = extrapolate(
        moment.centre,
        moment.velocity,
      );
      const lead: number = AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.horizontal(
          AutoMovieEngineVector3.subtract(before, moment.centre),
        ),
        direction,
      );
      const edge: number = exit(centre, direction);
      const bounds: IAutoMovieResolveBalanceOutcome.IBounds = {
      absorb:
        pushed > 0
          ? mass * w0 * Math.max(0, exit(before, direction))
          : Number.POSITIVE_INFINITY,
      step:
        pushed > 0
          ? mass *
            w0 *
            Math.max(0, edge + capturable * converged - lead)
          : Number.POSITIVE_INFINITY,
    };

      const base: Omit<
      IAutoMovieResolveBalanceOutcome.IOutcome,
      "outcome" | "steps"
    > = {
      velocity,
      angular,
      extrapolated,
      bounds,
    };
      if (
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(hull)(
        extrapolated,
      ) > 0
    )
      return { ...base, outcome: "absorb", steps: [] };

    // Steps along the capture point's lead from the centre, from the base's
    // edge that way.
      const away: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
        AutoMovieEngineVector3.subtract(extrapolated, moment.centre),
      );
      const distance: number = AutoMovieEngineVector3.length(away);
      const along: IAutoMovieVector3 =
      distance > 0
        ? AutoMovieEngineVector3.scale(away, 1 / distance)
        : direction;
      const rim: number = exit(centre, along);
      let left: number = Math.max(0, distance - rim) * diverged;
      if (left >= capturable) return { ...base, outcome: "fall", steps: [] };
      const steps: IAutoMovieVector3[] = [];
      let from: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(along, rim),
      );
      for (;;) {
        if (left <= caught) {
          steps.push(
            AutoMovieEngineVector3.add(
              from,
              AutoMovieEngineVector3.scale(along, Math.min(left, reach)),
            ),
          );
          return { ...base, outcome: "step", steps };
        }
      // Below the fixed point the recurrence shrinks the distance, by
      // (a - 1)(d* - left) a step. Where that is under half the spacing of
      // doubles at `left` the arithmetic cannot tell `left` from d* and the
      // distance stays put forever. When exp(ω0 step) overflows, d* is not a
      // number though its limit is reach + margin, which this distance already
      // passes. Either way no representable number of steps catches the body:
      // the fixed point's own outcome, a fall.
        const next: number = (left - caught) * a;
        if (next >= left) return { ...base, outcome: "fall", steps: [] };
        steps.push(
          AutoMovieEngineVector3.add(
            from,
            AutoMovieEngineVector3.scale(along, reach),
          ),
        );
        from = AutoMovieEngineVector3.add(
        from,
        AutoMovieEngineVector3.scale(along, caught),
      );
        left = next;
      }
    };
  }

  /**
   * The body's state, the impulse, the support and the first foot's landing at
   * one moment.
   */
  export type IBalanceMoment = Pick<
    IAutoMovieResolveBalanceOutcome.IProps,
    "centre" | "velocity" | "impulse" | "at" | "support" | "first"
  >;

  /**
   * Prepare instantaneous centroidal momentum from actual bone-origin rates.
   *
   * The model, posed parts, bones and rates must describe the same instant and
   * the same unchanged mass model, in one common frame. Bone linear rates are
   * metres per second and angular rates radians per second in that frame. Parts
   * and their centre come from the existing mass-model pose owner; principal
   * axes retain that owner's actual principal-to-common rotation. A part's
   * centre moves at `v_bone + omega_bone cross (c_part - p_bone)`. The result
   * has the existing momentum shape, with centre and rates at this instant
   * rather than at the middle of a finite interval.
   *
   * Every part remains present, including zero-mass parts whose intrinsic
   * inertia can still contribute spin under the existing mass-model contract.
   * The whole body needs finite positive mass. Inputs are borrowed for this
   * synchronous reduction, and every returned vector is fresh. This function
   * does not replace the two-pose momentum API or certify callback
   * derivatives.
   *
   * @param model The same ordered SI mass model that produced posed.
   * @returns The reader of its rigid parts and mass-weighted centre at this
   *   instant, the actual common-frame bone poses used to produce them and the
   *   actual common-frame origin and angular derivatives of the bones:
   *   instantaneous centre, centre velocity and linear/angular momentum.
   * @throws {Error} When total mass is not positive, part count/masses do not
   *   match, or a segment's bone/rate is missing.
   */
  export function prepareResolveAutoMovieMomentumRates(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (
    posed: IPosedBody,
    bones: IAutoMovieResolvedBones,
    rates: readonly (
      | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
      | undefined
    )[],
  ) => IAutoMovieBodyMomentum {
    const indices: readonly number[] = segmentIndices(model);
    return (
      posed: IPosedBody,
      bones: IAutoMovieResolvedBones,
      rates: readonly (
        | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
        | undefined
      )[],
    ): IAutoMovieBodyMomentum => {
      if (model.mass <= 0)
      throw new Error("Instantaneous momentum needs positive total mass");
      if (posed.parts.length !== model.segments.length)
      throw new Error(
        "Instantaneous momentum needs this model's ordered posed parts",
      );

      const partRates: IPartRate[] = [];
      let mass: number = 0;
      let linearX: number = 0;
      let linearY: number = 0;
      let linearZ: number = 0;
      for (let i: number = 0; i < model.segments.length; i++) {
        const segment: IAutoMovieResolveCenterOfMass.ISegment =
        model.segments[i]!;
        const part: IAutoMovieCombinePhysicalMassProperties.IPart =
        posed.parts[i]!;
        const index: number = indices[i]!;
        const bone: IAutoMovieResolvedBone | undefined = bones[index];
        const rate:
        | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
        | undefined = rates[index];
        if (bone === undefined || rate === undefined)
        throw new Error(
          `Instantaneous momentum needs the posed bone and rate ${segment.bone}`,
        );
        if (part.mass < 0 || !Object.is(part.mass, segment.mass))
        throw new Error(
          `Instantaneous momentum needs this model's part mass for ${segment.bone}`,
        );

      // The posed COM already contains the actual rotated bone-local offset.
      // Its difference from the bone origin is in the rate's common frame.
        const x: number = part.centerOfMass.x - bone.worldPosition.x;
        const y: number = part.centerOfMass.y - bone.worldPosition.y;
        const z: number = part.centerOfMass.z - bone.worldPosition.z;
        const angular: IAutoMovieVector3 = {
          x: rate.angular.x,
          y: rate.angular.y,
          z: rate.angular.z,
        };
        const linear: IAutoMovieVector3 = {
          x: rate.linear.x + (angular.y * z - angular.z * y),
          y: rate.linear.y + (angular.z * x - angular.x * z),
          z: rate.linear.z + (angular.x * y - angular.y * x),
        };
        partRates.push({ velocity: linear, angular });
        mass += part.mass;
        linearX += part.mass * linear.x;
        linearY += part.mass * linear.y;
        linearZ += part.mass * linear.z;
      }
      if (!Object.is(mass, model.mass))
      throw new Error(
        "Instantaneous momentum needs the model's exact ordered mass sum",
      );

      const velocity: IAutoMovieVector3 = {
        x: linearX / model.mass,
        y: linearY / model.mass,
        z: linearZ / model.mass,
      };
      let angularX: number = 0;
      let angularY: number = 0;
      let angularZ: number = 0;
      for (let i: number = 0; i < posed.parts.length; i++) {
        const part: IAutoMovieCombinePhysicalMassProperties.IPart =
        posed.parts[i]!;
        const rate: IPartRate = partRates[i]!;
        const x: number = part.centerOfMass.x - posed.centre.x;
        const y: number = part.centerOfMass.y - posed.centre.y;
        const z: number = part.centerOfMass.z - posed.centre.z;
        const vx: number = rate.velocity.x - velocity.x;
        const vy: number = rate.velocity.y - velocity.y;
        const vz: number = rate.velocity.z - velocity.z;
        const spin: IAutoMovieVector3 =
        AutoMovieEnginePhysicalInertiaTensor.prepareSpin(part)(
          part.inertiaRotation,
          rate.angular,
        );

      // Removing the COM velocity before each cross product keeps uniform
      // translation out of the orbital momentum about that same COM.
        angularX += (y * vz - z * vy) * part.mass + spin.x;
        angularY += (z * vx - x * vz) * part.mass + spin.y;
        angularZ += (x * vy - y * vx) * part.mass + spin.z;
      }
      const linear: IAutoMovieVector3 = { x: linearX, y: linearY, z: linearZ };
      const angular: IAutoMovieVector3 = {
        x: angularX,
        y: angularY,
        z: angularZ,
      };
      return {
        centre: { x: posed.centre.x, y: posed.centre.y, z: posed.centre.z },
        velocity,
        linear,
        angular,
      };
    };
  }

  /**
   * Build the rigid rest-pose ring modules shared by the polygon body mesh and
   * its collision solids.
   *
   * A forward and lower jaw tip shapes the head's lower ring, pitched along the
   * line from behind the neck to the jaw tip, while the cranial rings stay
   * level and the supplied crown is kept. A ring's points lie in its own
   * section plane, so two rings of one module need not be parallel. When a foot
   * supplies a heel and a same-side hallux tip, their horizontal direction
   * aligns the rigid foot and toe rings. Otherwise, each region follows the
   * joint-based shape. The forefoot rings centre on the toe roots' span across
   * the foot and reach its borders, each root's girth radius beyond its centre,
   * so the drawn breadth across the metatarsal heads is that span. The supplied
   * joints remain the pivots of the finished modules.
   *
   * @param bones Required torso, arm, finger, leg and toe rest joints in
   *   parent-before-child order. Coordinates and half-dimensions use metres in
   *   the Human frame, +X forward, +Y up and +Z to the left.
   * @returns Modules in drawing order, followed by the remaining segments in
   *   joint order.
   * @throws {Error} When a required joint or endpoint is missing, a palm has no
   *   length to its fingers, or a supplied foot outline has zero horizontal
   *   direction.
   */
  export function resolveAutoMovieHumanoidRingModules(
    bones: readonly IAutoMovieResolveHumanoidRingModules.IBone[],
  ): IAutoMovieResolveHumanoidRingModules.IModule[] {
    function find(
      name: string,
    ): IAutoMovieResolveHumanoidRingModules.IBone | undefined {
      return [...bones]
        .reverse()
        .find(
          (bone: IAutoMovieResolveHumanoidRingModules.IBone): boolean =>
            bone.bone === name,
        );
    }
    function childrenOf(
      parent: IAutoMovieResolveHumanoidRingModules.IBone,
    ): IAutoMovieResolveHumanoidRingModules.IBone[] {
      return bones.filter(
        (bone: IAutoMovieResolveHumanoidRingModules.IBone): boolean =>
          bone.parent === parent.bone,
      );
    }
    function boneAt(name: string): IAutoMovieResolveHumanoidRingModules.IBone {
      const bone: IAutoMovieResolveHumanoidRingModules.IBone | undefined =
        find(name);
      if (bone === undefined)
        throw new Error(`Missing ring module skeleton bone: ${name}`);
      return bone;
    }
    function at(
      bone: IAutoMovieResolveHumanoidRingModules.IBone,
    ): IAutoMovieVector3 {
      return vector(bone.position);
    }
    function average(
      list: readonly IAutoMovieResolveHumanoidRingModules.IBone[],
    ): IAutoMovieVector3 {
      if (list.length === 0)
        throw new Error("A ring module requires joint endpoints");
      let centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const bone of list)
        centre = AutoMovieEngineVector3.add(centre, at(bone));
      return AutoMovieEngineVector3.scale(centre, 1 / list.length);
    }
    const modules: IAutoMovieResolveHumanoidRingModules.IModule[] = [];
    function add(
      bone: IAutoMovieResolveHumanoidRingModules.IBone,
      sections: ISection[],
      axis: IAutoMovieVector3,
      breadth: IAutoMovieVector3 | null,
      pole: IAutoMovieVector3 | null,
    ): void {
      // A section frame: the plane's normal, the first in-plane axis across the
      // breadth axis (forward when none is given), the second along it. Every
      // section lies square to the module's axis unless it names its own normal.
      function frame(
        plane: IAutoMovieVector3,
      ): [IAutoMovieVector3, IAutoMovieVector3] {
        const normal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          plane,
          1 / AutoMovieEngineVector3.length(plane),
        );
        let u: IAutoMovieVector3 =
          breadth === null
            ? { x: 1, y: 0, z: 0 }
            : AutoMovieEngineVector3.cross(breadth, normal);
        u = AutoMovieEngineVector3.subtract(
          u,
          AutoMovieEngineVector3.scale(
            normal,
            AutoMovieEngineVector3.dot(u, normal),
          ),
        );
        if (AutoMovieEngineVector3.dot(u, u) < Number.EPSILON)
          u = AutoMovieEngineVector3.subtract(
            { x: 0, y: 1, z: 0 },
            AutoMovieEngineVector3.scale(normal, normal.y),
          );
        u = AutoMovieEngineVector3.scale(
          u,
          1 / AutoMovieEngineVector3.length(u),
        );
        const cross: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
          normal,
          u,
        );
        return [
          u,
          AutoMovieEngineVector3.scale(
            cross,
            1 / AutoMovieEngineVector3.length(cross),
          ),
        ];
      }
      const square: [IAutoMovieVector3, IAutoMovieVector3] = frame(axis);
      modules.push({
        bone: bone.bone,
        axis,
        breadth,
        pole,
        rings: sections.map(
          ({
            normal,
            ...ring
          }: ISection): IAutoMovieResolveHumanoidRingModules.IRing => {
            const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] =
              normal === undefined ? square : frame(normal);
            return {
              ...ring,
              points: Array.from(
                { length: SIDES },
                (_: unknown, index: number): IAutoMovieVector3 => {
                  const angle: number = (2 * Math.PI * index) / SIDES;
                  return AutoMovieEngineVector3.add(
                    ring.centre,
                    AutoMovieEngineVector3.add(
                      AutoMovieEngineVector3.scale(
                        u,
                        Math.cos(angle) * ring.depth,
                      ),
                      AutoMovieEngineVector3.scale(
                        v,
                        Math.sin(angle) * ring.breadth,
                      ),
                    ),
                  );
                },
              ),
            };
          },
        ),
      });
    }

    // Shared horizontal boundaries keep the rest torso's adjoining modules
    // aligned.
    const hips: IAutoMovieResolveHumanoidRingModules.IBone = boneAt("hips");
    const spine: IAutoMovieResolveHumanoidRingModules.IBone = boneAt("spine");
    const chest: IAutoMovieResolveHumanoidRingModules.IBone = boneAt("chest");
    const neck: IAutoMovieResolveHumanoidRingModules.IBone = boneAt("neck");
    const head: IAutoMovieResolveHumanoidRingModules.IBone = boneAt("head");
    function span(left: string, right: string, floor: number): number {
      return Math.max(
        floor,
        Math.abs(boneAt(left).position[2] - boneAt(right).position[2]) / 2 +
          Math.max(boneAt(left).radius, boneAt(right).radius),
      );
    }
    const hipBreadth: number = span(
      "leftUpperLeg",
      "rightUpperLeg",
      hips.radius,
    );
    const shoulderBreadth: number = span(
      "leftUpperArm",
      "rightUpperArm",
      chest.radius,
    );
    const shoulderCentre: IAutoMovieVector3 = average([
      boneAt("leftUpperArm"),
      boneAt("rightUpperArm"),
    ]);
    const hipRing: ISection = section(at(hips), hips.radius, hipBreadth);
    // A trunk is wider than deep: the waist and chest keep their girth radius
    // as depth and widen to the anthropometric share of the shoulder breadth,
    // so the torso does not pinch between the hips and the shoulders.
    const lumbarRing: ISection = section(
      at(spine),
      spine.radius,
      Math.max(spine.radius, WAIST_SHARE * shoulderBreadth),
    );
    const chestRing: ISection = section(
      at(chest),
      chest.radius,
      Math.max(chest.radius, CHEST_SHARE * shoulderBreadth),
    );
    const pelvisBottom: IAutoMovieVector3 = at(hips);
    pelvisBottom.y -= Math.min(
      boneAt("leftUpperLeg").radius,
      boneAt("rightUpperLeg").radius,
    );
    add(
      hips,
      [section(pelvisBottom, hips.radius, hipBreadth), hipRing, lumbarRing],
      RING_UP,
      null,
      null,
    );
    add(spine, [lumbarRing, chestRing], RING_UP, null, null);

    // The neck and head stay on their own rigid pivots. The lower head ring
    // reaches the existing chin landmark and overlaps the neck behind the pivot;
    // it alone is pitched along that jaw line. The cranial rings stay square to
    // the upright head, so the brow, the eyes' front and the ears keep their
    // places and the face regions their anatomy.
    const crown: IAutoMovieVector3 =
      head.tip !== null
        ? vector(head.tip)
        : AutoMovieEngineVector3.add(at(head), {
            x: 0,
            y: 2 * head.radius,
            z: 0,
          });
    const neckTop: number = neck.radius * 0.92;
    const neckRings: ISection[] = [
      section(at(neck), neck.radius, neck.radius),
      section(at(head), neckTop, neckTop),
    ];
    const headCentre: IAutoMovieVector3 = at(head);
    const jawTip: readonly [number, number, number] | null | undefined =
      find("jaw")?.tip;
    const behind: number = headCentre.x - neckTop;
    let jawRing: ISection = neckRings[1]!;
    if (
      jawTip !== null &&
      jawTip !== undefined &&
      jawTip[0] > headCentre.x &&
      jawTip[1] < headCentre.y
    ) {
      const backY: number = headCentre.y - neckTop * NECK_PITCH_TANGENT;
      const slope: number = (jawTip[1] - backY) / (jawTip[0] - behind);
      const frameScale: number = Math.hypot(1, slope);
      jawRing = {
        centre: {
          x: (behind + jawTip[0]) / 2,
          y: (backY + jawTip[1]) / 2,
          z: headCentre.z,
        },
        depth: ((jawTip[0] - behind) / 2) * frameScale,
        breadth: neckTop,
        normal: { x: -slope, y: 1, z: 0 },
      };
    }
    const crownAt: (ratio: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(headCentre, crown);
    add(
      head,
      [
        jawRing,
        section(crownAt(0.35), head.radius, head.radius * 0.92),
        section(crownAt(0.75), head.radius * 0.85, head.radius * 0.8),
      ],
      RING_UP,
      null,
      crown,
    );
    add(
      chest,
      [
        chestRing,
        section(shoulderCentre, chest.radius, shoulderBreadth),
        neckRings[0]!,
      ],
      RING_UP,
      null,
      null,
    );
    add(neck, neckRings, RING_UP, null, null);

    const footAxes: IFootAxes = { left: undefined, right: undefined };
    for (const side of ["left", "right"] as const) {
      const hand: IAutoMovieResolveHumanoidRingModules.IBone = boneAt(
        `${side}Hand`,
      );
      const roots: IAutoMovieResolveHumanoidRingModules.IBone[] = [
        "Index",
        "Middle",
        "Ring",
        "Little",
      ].map(
        (digit: string): IAutoMovieResolveHumanoidRingModules.IBone =>
          boneAt(`${side}${digit}Proximal`),
      );
      // The palm's axis aims at the mean of the finger roots and its end
      // section sits at the farthest root along that axis, so every finger
      // starts on or inside the palm and no knuckle is left bare beyond it.
      const mean: IAutoMovieVector3 = average(roots);
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        mean,
        at(hand),
      );
      const reach: number = AutoMovieEngineVector3.length(toward);
      if (reach <= 0)
        throw new Error(
          `The palm of ${hand.bone} has no length to its fingers`,
        );
      const farthest: number = Math.max(
        ...roots.map(
          (root: IAutoMovieResolveHumanoidRingModules.IBone): number =>
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(at(root), at(hand)),
              toward,
            ) / reach,
        ),
      );
      const knuckles: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        at(hand),
        AutoMovieEngineVector3.scale(toward, farthest / reach),
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at(roots[0]!),
        at(roots[3]!),
      );
      const width: number =
        AutoMovieEngineVector3.length(across) / 2 +
        Math.max(roots[0]!.radius, roots[3]!.radius);
      const wrist: number = Math.min(
        hand.radius,
        boneAt(`${side}LowerArm`).radius,
      );
      add(
        hand,
        [
          section(at(hand), wrist, wrist),
          section(knuckles, hand.radius, Math.max(width, hand.radius)),
        ],
        AutoMovieEngineVector3.subtract(knuckles, at(hand)),
        across,
        null,
      );

      const subtalar: IAutoMovieResolveHumanoidRingModules.IBone = boneAt(
        `${side}Subtalar`,
      );
      const midfoot: IAutoMovieResolveHumanoidRingModules.IBone = boneAt(
        `${side}Midfoot`,
      );
      const toes: IAutoMovieResolveHumanoidRingModules.IBone[] =
        childrenOf(midfoot);
      const toeCentre: IAutoMovieVector3 = average(toes);
      const foot: IAutoMovieResolveHumanoidRingModules.IBone | undefined = find(
        `${side}Foot`,
      );
      const tip: readonly [number, number, number] | null | undefined = find(
        `${side}HalluxDistal`,
      )?.tip;
      const heel: IAutoMovieVector3 = at(subtalar);
      let lateral: IAutoMovieVector3 = RING_LEFT;
      let footAxis: IAutoMovieVector3 | undefined;
      if (foot?.heel !== undefined && tip !== null && tip !== undefined) {
        const rear: IAutoMovieVector3 = vector(foot.heel);
        const axis: IAutoMovieVector3 = {
          x: tip[0] - rear.x,
          y: 0,
          z: tip[2] - rear.z,
        };
        const length: number = AutoMovieEngineVector3.length(axis);
        if (length === 0)
          throw new Error(`Invalid polygon foot outline: ${foot.bone}`);
        footAxis = AutoMovieEngineVector3.scale(axis, 1 / length);
        footAxes[side] = footAxis;
        lateral = AutoMovieEngineVector3.cross(footAxis, RING_UP);
        const retreat: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(rear, heel),
          footAxis,
        );
        heel.x += footAxis.x * retreat;
        heel.z += footAxis.z * retreat;
      }
      // The toe roots and their girths span the metatarsal heads across the
      // foot. A fanned row is not symmetric about its mean root or about the
      // midfoot joint, so the forefoot sections centre on the span itself and
      // reach its two borders, no farther.
      let inner: number = Infinity;
      let outer: number = -Infinity;
      let toeReach: number = subtalar.radius;
      for (const toe of toes) {
        const across: number = AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(at(toe), toeCentre),
          lateral,
        );
        inner = Math.min(inner, across - toe.radius);
        outer = Math.max(outer, across + toe.radius);
        toeReach = Math.max(toeReach, Math.abs(across) + toe.radius);
      }
      const footWidth: number = Math.max(subtalar.radius, (outer - inner) / 2);
      const middle: number = (outer + inner) / 2;
      // The forefoot's plantar depth stays the girth's over the farther toe
      // root's reach, so the sole keeps the plane the stance and contact laws
      // stand it on; only its borders across the foot move.
      const depth: number = (midfoot.radius * midfoot.radius) / toeReach;
      function centred(point: IAutoMovieVector3): IAutoMovieVector3 {
        return AutoMovieEngineVector3.add(
          point,
          AutoMovieEngineVector3.scale(
            lateral,
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(toeCentre, point),
              lateral,
            ) + middle,
          ),
        );
      }
      const tread: IAutoMovieVector3 = centred(at(midfoot));
      const forefoot: IAutoMovieVector3 = centred(toeCentre);
      add(
        subtalar,
        [
          section(heel, subtalar.radius, subtalar.radius),
          { centre: tread, depth, breadth: footWidth },
        ],
        footAxis ?? AutoMovieEngineVector3.subtract(at(midfoot), at(subtalar)),
        lateral,
        null,
      );
      add(
        midfoot,
        [
          { centre: tread, depth, breadth: footWidth },
          { centre: forefoot, depth, breadth: footWidth },
        ],
        footAxis ?? AutoMovieEngineVector3.subtract(toeCentre, at(midfoot)),
        lateral,
        null,
      );
    }

    // Each remaining segment once. Scapula and foot joints are coincident
    // driving pivots whose descendants carry the form.
    for (const bone of bones) {
      if (
        modules.some(
          (module: IAutoMovieResolveHumanoidRingModules.IModule): boolean =>
            module.bone === bone.bone,
        ) ||
        /(?:Shoulder|Scapula|Foot|Eye)$/.test(bone.bone) ||
        bone.bone === "jaw" ||
        bone.bone === "atlas"
      )
        continue;
      const next: IAutoMovieResolveHumanoidRingModules.IBone | undefined =
        childrenOf(bone).find(
          (child: IAutoMovieResolveHumanoidRingModules.IBone): boolean =>
            child.bone !== "jaw" && !child.bone.endsWith("Eye"),
        );
      const end: readonly [number, number, number] | undefined =
        bone.tip ?? next?.position;
      if (end === undefined) continue;
      const start: IAutoMovieVector3 = at(bone);
      const finish: IAutoMovieVector3 = vector(end);
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        finish,
        start,
      );
      if (AutoMovieEngineVector3.dot(axis, axis) <= 0) continue;
      const distal: number =
        bone.tip === null
          ? Math.min(bone.radius, next?.radius ?? bone.radius)
          : bone.radius * TIP_BEVEL;
      const toe: RegExpExecArray | null =
        /^(left|right)(?:Hallux|Toe[2-5])/.exec(bone.bone);
      const outlineAxis: IAutoMovieVector3 | undefined =
        toe === null ? undefined : footAxes[toe[1] as "left" | "right"];
      // A hand phalanx collides as the capsule of its girth radius from its
      // joint, whose cap ends at its tip (the profile's capsule phalanges); its
      // other rings lie within that capsule, and a leaf's bevelled end ring is
      // set back from the tip until it does too: the cap's centre lies
      // c = min(r, span) behind the tip, so a ring of radius rho at depth s
      // behind the tip lies on the cap when (c - s)^2 + rho^2 = r^2.
      const length: number = Math.sqrt(AutoMovieEngineVector3.dot(axis, axis));
      const setBack: number =
        bone.tip !== null && HAND_DIGIT.test(bone.bone)
          ? Math.max(
              0,
              Math.min(bone.radius, length) -
                Math.sqrt(bone.radius * bone.radius - distal * distal),
            )
          : 0;
      const lineAt: (ratio: number) => IAutoMovieVector3 =
        AutoMovieEngineVector3.prepareLerp(start, finish);
      const last: IAutoMovieVector3 =
        setBack === 0 ? finish : lineAt(1 - setBack / length);
      add(
        bone,
        [
          { centre: start, depth: bone.radius, breadth: bone.radius },
          {
            centre: lineAt(0.5),
            depth: bone.radius,
            breadth: bone.radius,
          },
          { centre: last, depth: distal, breadth: distal },
        ],
        outlineAxis ?? axis,
        outlineAxis === undefined
          ? null
          : AutoMovieEngineVector3.cross(outlineAxis, RING_UP),
        null,
      );
    }
    return modules;
  }

  function preparePoseResolution(
    skeleton: IAutoMovieSkeleton,
    jointAxes:
      | Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
      | undefined,
    restFrames:
      | Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>
      | undefined,
    topology: IAutoMovieSkeletonTopology,
    requested: readonly AutoMovieHumanoidBone[] | undefined,
    indexed: boolean,
  ): (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] {
    const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
      AutoMovieEngineKinematics.skeletonJointAxes(skeleton, jointAxes);
    const fallback: IJointComposer = prepareJointComposer(undefined, undefined);
    const composers: (IJointComposer | undefined)[] = [];
    if (axes !== NO_JOINT_AXES || restFrames !== undefined)
      for (const bone of AutoMovieEngineBoneNames) {
        const basis: IAutoMovieJointAxes | undefined = axes[bone];
        const frame: IAutoMovieRestFrame | undefined = restFrames?.[bone];
        if (basis !== undefined || frame !== undefined)
          composers[AutoMovieEngineBoneIndex[bone]] = prepareJointComposer(
            basis,
            frame,
          );
      }

    const demand: boolean[] = [];
    for (const bone of requested ?? [])
      demand[AutoMovieEngineBoneIndex[bone]] = true;

    // Reserve the parent row before visiting children. Keep only demanded paths.
    // Parent rows index composed frames as in ozz-animation's LocalToModelJob.
    // https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc
    const links: IPoseLink[] = [];
    let nextOutput: number = 0;
    function visit(bone: IAutoMovieBone, parent: number): void {
      const place: number = links.length;
      const index: number = AutoMovieEngineBoneIndex[bone.bone];
      const output: number =
        requested === undefined || demand[index] === true
          ? indexed
            ? index
            : nextOutput++
          : -1;
      ++links.length;
      for (const child of topology.children[index] ?? []) visit(child, place);
      if (output < 0 && links.length === place + 1) --links.length;
      else links[place] = {
        index,
        parent,
        output,
        resolve: prepareResolvePoseBone(bone),
      };
    }
    for (const root of topology.roots) visit(root, -1);

    return (pose: IAutoMoviePose): IAutoMovieResolvedBone[] => {
      const articulation: (IAutoMovieQuaternion | undefined)[] = [];
      for (const joint of pose.joints) {
        const index: number = AutoMovieEngineBoneIndex[joint.bone];
        articulation[index] = (composers[index] ?? fallback)(joint);
      }
      const root: IAutoMoviePose["root"] = pose.root;
      const rootTranslation: IAutoMovieVector3 = root?.translation ?? WORLD_ORIGIN;
      const rootRotation: IAutoMovieQuaternion = root?.rotation ?? REST_ROTATION;
      const read: IAutoMovieResolvedBone[] = [];
      const resolved: IAutoMovieResolvedBone[] = [];
      for (const link of links) {
        const parent: IAutoMovieResolvedBone | undefined = read[link.parent];
        const reading: IAutoMovieResolvedBone = link.resolve(
          parent === undefined ? rootRotation : parent.worldRotation,
          parent === undefined ? rootTranslation : parent.worldPosition,
          articulation[link.index] ?? REST_ROTATION,
        );
        read.push(reading);
        if (link.output >= 0) resolved[link.output] = reading;
      }
      return resolved;
    };
  }

  /**
   * The depth a pressed human skin gives, metres: 10 mm. Two of one body's own
   * rigid modules or collision solids that meet within it rest against each
   * other, as soft tissue presses; deeper, one passes through the other. It is
   * the motion tangle audit's limit in `@automovie/motions` and
   * the placed-scene collision check's give between a jointed body's own parts,
   * so a contact and an error are one boundary in both: the film's tolerance
   * of the body against itself (`AutoMovieEngineFilmTolerance.SELF`).
   */
  export const HUMANOID_SKIN_GIVE: number = AutoMovieEngineFilmTolerance.SELF;

  /**
   * The three bones of a handed digit, from the hand outward.
   *
   * A finger reads its proximal, intermediate and distal phalanges. The thumb
   * has no intermediate phalanx, so it reads its metacarpal, proximal and
   * distal bones instead.
   *
   * @param digit The digit on the performer's own side, such as `leftThumb`.
   * @returns A fresh tuple of the digit's base, middle and distal bones.
   */
  export function humanoidDigitBones(
    digit: AutoMovieHumanDigit,
  ): [AutoMovieHumanoidBone, AutoMovieHumanoidBone, AutoMovieHumanoidBone] {
    const thumb: boolean = digit.endsWith("Thumb");
    return [
      (thumb
        ? digit + "Metacarpal"
        : digit + "Proximal") as AutoMovieHumanoidBone,
      (thumb
        ? digit + "Proximal"
        : digit + "Intermediate") as AutoMovieHumanoidBone,
      (digit + "Distal") as AutoMovieHumanoidBone,
    ];
  }

  /**
   * The tip and the pad of every digit of both hands, as bone-local frames on
   * each digit's distal phalanx.
   *
   * A digit's tip is where a ray from its last joint, along its distal phalanx
   * (the line from the joint before it), leaves the phalanx's colliders, with
   * the exited collider's outward normal: the index fingertip as
   * `resolveAutoMovieHumanoidSurfaces` has always placed it, now for every
   * digit. Its pad is the palmar face of the same phalanx: where a ray from the
   * middle of the phalanx, between the last joint and the tip, leaves the
   * colliders toward the palm's side. The palm faces -Y in the canonical rest
   * (`AutoMovieEngineHumanoidRestFrame`), so the palmar direction is -Y made
   * perpendicular to the phalanx; the rig's thumb lies in the palm's plane with
   * its nail up, so its pad faces the same side. A profile with no segment for
   * a phalanx reads the hand's colliders instead, as the index tip did.
   *
   * Both sides are resolved; the caller replaces each left frame with its right
   * twin's mirror image, as it does for every region.
   *
   * @param rays The rest-pose readers of the body
   *   (`AutoMovieEngineHumanoidSurfaceRays.prepareTools`).
   * @param profile The body's physical profile, segments keyed by rig bones.
   * @returns The tip and pad frames of every digit, keyed by region.
   * @throws {Error} When a digit bone is missing or a ray misses its colliders.
   */
  export function autoMovieHumanoidDigitSurfaces(
    rays: Pick<IAutoMovieHumanoidSurfaceReader, "at" | "local" | "surface">,
    profile: IAutoMoviePhysicalProfile,
  ): Partial<
    Record<AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaces.IFrame>
  > {
    const out: Partial<
      Record<AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaces.IFrame>
    > = {};
    const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
    for (const [side, Side] of [
      ["left", "Left"],
      ["right", "Right"],
    ] as const) {
      for (const digit of DIGITS) {
        const [, before, distal] = AutoMovieEngineKinematics.humanoidDigitBones(
          `${side}${digit}`,
        );
        const joint: IAutoMovieVector3 = rays.at(distal).worldPosition;
        const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          joint,
          rays.at(before).worldPosition,
        );

        // The phalanx's own colliders, or the hand's when the profile gives
        // the phalanx none.
        const phalanx: AutoMovieHumanoidBone = profile.segments.some(
          (x: IAutoMoviePhysicalSegment): boolean => x.bone === distal,
        )
          ? distal
          : (`${side}Hand` as AutoMovieHumanoidBone);
        const name: string = digit.toLowerCase();
        const tip: IAutoMovieHumanoidSurfaceRays.ISurfacePoint = rays.surface(
          phalanx,
          joint,
          along,
        );
        out[`${name}Tip${Side}` as AutoMovieHumanoidRegion] = rays.local(
          distal,
          tip.point,
          tip.normal,
        );

        // The pad: from the phalanx's middle toward the palm's side.
        const unit: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(along);
        const palmar: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(
            down,
            AutoMovieEngineVector3.scale(
              unit,
              AutoMovieEngineVector3.dot(down, unit),
            ),
          ),
        );
        const pad: IAutoMovieHumanoidSurfaceRays.ISurfacePoint = rays.surface(
          phalanx,
          AutoMovieEngineVector3.prepareLerp(joint, tip.point)(0.5),
          palmar,
        );
        out[`${name}Pad${Side}` as AutoMovieHumanoidRegion] = rays.local(
          distal,
          pad.point,
          pad.normal,
        );
      }
    }
    return out;
  }

  /**
   * The extent of every region of a body: the radius of the disc about the
   * region's point that is still that region, read from the body's own rest
   * pose. A named region of the skin reaches until the next one begins, so its
   * disc reaches half way to the nearest other region that faces the same way
   * (two discs overlap on the surface only where they face it from one side, so
   * a palm and the back of the same hand, a chest and an upper back, are never
   * each other's bound), and no farther than half its segment's least breadth,
   * so the disc stays on the face of the segment it lies on (a forearm's disc
   * does not wrap round to the arm's other side). No region is smaller than the
   * 10 mm a pressed skin gives, the contact tolerance a hand on it is read
   * against.
   */
  export function autoMovieHumanoidSurfaceExtents(
    regions: Readonly<
      Record<AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaces.IFrame>
    >,
    at: (bone: AutoMovieHumanoidBone) => IAutoMovieResolvedBone,
    bounds: IAutoMovieHumanoidSurfaceExtents.ReadBounds,
  ): Record<AutoMovieHumanoidRegion, number> {
    const placed: IPlaced[] = Object.entries(regions).map(
      ([name, frame]: [string, IAutoMovieHumanoidSurfaces.IFrame]): IPlaced => {
        const bone: IAutoMovieResolvedBone = at(frame.bone);
        const frameBone: AutoMovieHumanoidBone = frame.bone;
        const origin: IAutoMovieVector3 = bone.worldPosition;
        const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          bone.worldRotation,
          frame.point,
        );
        point.x = origin.x + point.x;
        point.y = origin.y + point.y;
        point.z = origin.z + point.z;
        return {
          name: name as AutoMovieHumanoidRegion,
          bone: frameBone,
          point,
          normal: AutoMovieEngineQuaternion.rotateVector(
            bone.worldRotation,
            frame.normal,
          ),
        };
      },
    );
    const nearest: number[] = new Array<number>(placed.length).fill(Infinity);
    for (let i: number = 0; i < placed.length; i++) {
      const region: IPlaced = placed[i]!;
      for (let j: number = i + 1; j < placed.length; j++) {
        const other: IPlaced = placed[j]!;
        if (
          other.name !== region.name &&
          AutoMovieEngineVector3.dot(other.normal, region.normal) > 0
        ) {
          const distance: number = AutoMovieEngineVector3.distance(
            other.point,
            region.point,
          );
          nearest[i] = Math.min(nearest[i]!, distance);
          nearest[j] = Math.min(nearest[j]!, distance);
        }
      }
    }
    const out: Record<AutoMovieHumanoidRegion, number> = {} as Record<
      AutoMovieHumanoidRegion,
      number
    >;
    for (let i: number = 0; i < placed.length; i++) {
      const region: IPlaced = placed[i]!;
      const box: IAutoMovieHumanoidSurfaceExtents.IReadBoundsResult = bounds(
        region.bone,
      );
      const breadth: number = Math.min(
        box.max.x - box.min.x,
        box.max.y - box.min.y,
        box.max.z - box.min.z,
      );
      out[region.name] = Math.max(
        CONTACT,
        Math.min(nearest[i]! / 2, breadth / 2),
      );
    }
    return out;
  }

  /**
   * The per-bone clinical axes a skeleton articulates with: each bone's own
   * declared {@link IAutoMovieBone.axes}, then the host's `jointAxes` table.
   *
   * A bone that declares axes describes its own rest frame, so its declaration
   * wins over a table the host chose for a whole family of rigs, such as
   * `AutoMovieEngineHumanoidJointAxes`; every other bone keeps the table's
   * entry, and a bone in neither falls through to
   * `AutoMovieEngineDefaultJointAxes` where the caller reads it. Every engine
   * entry that receives both a skeleton and a table, forward or inverse, reads
   * its table through this or applies the same precedence per bone, so pose
   * resolution, baking and the solvers agree on one rig.
   *
   * Returns `jointAxes` itself when no bone declares axes, and a shared frozen
   * empty table when it is also omitted, so the common case allocates nothing;
   * otherwise a new table that the caller owns. The declared axes are not
   * validated here: `validateModel` admits them, and `normalizeJointAxes`
   * throws on a malformed basis where it is used.
   *
   * @param skeleton Rig whose bones may declare axes.
   * @param jointAxes Host table for the bones that declare none.
   */
  export function skeletonJointAxes(
    skeleton: IAutoMovieSkeleton,
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  ): Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> {
    const declared: readonly IAutoMovieBone[] = skeleton.bones.filter(
      (bone: IAutoMovieBone): boolean => bone.axes !== undefined,
    );
    return declared.length === 0
      ? (jointAxes ?? NO_JOINT_AXES)
      : {
          ...jointAxes,
          ...Object.fromEntries(
            declared.map(
              (bone: IAutoMovieBone): [string, IAutoMovieJointAxes] => [
                bone.bone,
                bone.axes!,
              ],
            ),
          ),
        };
  }

  /**
   * Prepare the closed-form angles of a two-segment chain whose tip reaches a
   * goal at straight-line `distance` from its root, by the law of cosines.
   *
   * `bend` is the interior angle at the mid joint, 180 straight and smaller as
   * the chain folds; `lift` is the angle between the upper segment and the
   * root-to-goal line. The caller orients the chain toward the goal and turns
   * the mid joint and the root by these angles. A distance below `|upper −
   * lower|` or above `upper + lower` is clamped to that bound and `clamped` is
   * set, so the chain fully folds or extends instead of producing `NaN`. When
   * both segments are equal and the goal is at the root, `lift` is 0.
   *
   * Lengths and distance share one unit. Throws when a length is not positive,
   * the distance is negative, or relative side products cannot be represented
   * after common rescaling. Extreme common units are rescaled before squaring;
   * ordinary lengths retain their arithmetic order.
   *
   * @param upper Root-to-mid segment length, positive.
   * @param lower Mid-to-tip segment length, positive.
   * @returns The reader of the root-to-goal distance, non-negative.
   */
  export function prepareSolveTwoBoneIK(
    upper: number,
    lower: number,
  ): (distance: number) => IAutoMovieTwoBoneIK {
    validateSegmentLength("upper", upper);
    validateSegmentLength("lower", lower);
    const min: number = Math.abs(upper - lower);
    const max: number = upper + lower;
    const longest: number = Math.max(upper, lower);
    return (distance: number): IAutoMovieTwoBoneIK => {
      validateReachDistance(distance);
      const clamped: boolean = distance < min || distance > max;
      const reach: number = Math.min(Math.max(distance, min), max);
      const magnitude: number = Math.max(longest, reach);
      const scaled: boolean = magnitude < 2 ** -511 || magnitude > 2 ** 510;
      const u: number = scaled ? upper / magnitude : upper;
      const l: number = scaled ? lower / magnitude : lower;
      const d: number = scaled ? reach / magnitude : reach;
      if (u * l === 0 || (reach !== 0 && (d === 0 || u * d === 0)))
        throw new Error("two-bone IK side ratios exceed represented precision.");
      const bend: number = acosDeg((u * u + l * l - d * d) / (2 * u * l));
      const lift: number =
        d === 0 ? 0 : acosDeg((u * u + d * d - l * l) / (2 * u * d));
      return { bend, lift, clamped };
    };
  }

  /**
   * Every reason a joint-axis basis cannot serve the clinical angle
   * conversions, as located issues; an empty list means the basis is usable.
   *
   * Each axis must have finite components and a length above `1e-9`; it need
   * not be unit length, because {@link normalizeJointAxes} normalizes after this
   * check. When all three axes have a direction, each pair must be orthogonal
   * within an absolute cosine of `1e-6`, so the clinical angles form a real
   * basis instead of silently skewing forward or inverse kinematics. A declared
   * `twistPlacement` must be `"proximal"` or `"distal"`. The only explicit
   * `rotationOrder` is `"flexion-abduction-twist"`, which permits omitted or
   * distal twist placement. Issues are listed in that order, each with a path
   * under `path` such as `<path>.twist.y`.
   *
   * @param axes Basis to check; read, never modified.
   * @param path Diagnostic path prefix naming the caller's input.
   */
  export function validateJointAxesBasis(
    axes: IAutoMovieJointAxes,
    path: string,
  ): IAutoMovieJointAxesIssue[] {
    return validateClinicalJointAxesBasis(axes, path);
  }

  /**
   * Prepare a body's balance at one instant as inspection marks: the centre of
   * mass, or the extrapolated centre the caller balances on, as a point, and
   * the base of support as the polygon around the support points on the floor
   * plane.
   *
   * The base of support is the convex hull of the support points in the
   * horizontal XZ plane, as `resolveAutoMovieCenterOfMassImplementation.margin`
   * measures balance on it, drawn as a closed polyline through the hull's
   * points at their own heights; one support point is drawn as a point and two
   * as a segment. The centre is flagged when its margin of stability on that
   * base is negative, that is when it lies outside the base.
   *
   * | Kind      | Label             | Colour          | Path             |
   * | --------- | ----------------- | --------------- | ---------------- |
   * | `com`     | `centre of mass`  | Olive `6b8e23`  | `<path>/com`     |
   * | `support` | `base of support` | Sienna `a0522d` | `<path>/support` |
   *
   * Both are in world metres and unanchored. It throws when there is no support
   * point.
   *
   * @param path The body's path, which the marks extend.
   * @returns The reader of the centre the caller balances on, world metres (the
   *   centre of mass of `prepareResolveAutoMovieCenterOfMassPlace`, or its
   *   extrapolation by `prepareResolveAutoMovieCenterOfMassExtrapolate`, Hof
   *   2005), and the support contact points, world metres: the centre's mark,
   *   then the base's.
   */
  export function prepareMarkAutoMovieBalance(
    path: IAutoMovieMarkBalance.IProps["path"],
  ): (
    centre: IAutoMovieMarkBalance.IProps["centre"],
    support: IAutoMovieMarkBalance.IProps["support"],
  ) => IAutoMovieMark[] {
    const comPath: string = `${path}/com`;
    const supportPath: string = `${path}/support`;
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    return (
      centre: IAutoMovieMarkBalance.IProps["centre"],
      support: IAutoMovieMarkBalance.IProps["support"],
    ): IAutoMovieMark[] => {
      if (support.length === 0)
        throw new Error("markAutoMovieBalance: there is no support point");
      const hull: IAutoMovieVector3[] = hullOf(support);
      const margin: number =
        AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
          support,
        )(centre);
      const points: number[] = hull.flatMap(
        (point: IAutoMovieVector3): number[] => [point.x, point.y, point.z],
      );
      return [
        {
          path: comPath,
          kind: "com",
          label: "centre of mass",
          color: 0x6b8e23,
          shape: {
            type: "points",
            points: [centre.x, centre.y, centre.z],
          },
          flagged: margin < 0,
          anchor: null,
        },
        {
          path: supportPath,
          kind: "support",
          label: "base of support",
          color: 0xa0522d,
          shape:
            hull.length === 1
              ? { type: "points", points }
              : hull.length === 2
                ? { type: "segments", points }
                : { type: "polyline", points, closed: true },
          flagged: false,
          anchor: null,
        },
      ];
    };
  }

  /**
   * Turn joints' range-of-motion overshoot at one instant into flagged
   * inspection marks at the joints that exceed their range.
   *
   * Each entry is a joint's path, its world position in metres and its
   * overshoot in degrees, as `prepareJointRomOvershoot` measures it. A joint with a
   * positive overshoot, or an unmeasurable one (`Infinity`), becomes one
   * flagged point of kind `rom`, label `range overshoot`, colour olive drab
   * `556b2f`, at path `<path>/rom`; a joint within its range draws nothing. The
   * mark is in world metres and unanchored.
   *
   * It throws for a negative overshoot.
   *
   * @param entries Joints with their world positions and measured overshoots.
   * @returns One flagged mark per joint past its range, in the entries' order.
   */
  export function markAutoMovieRomOvershoot(
    entries: IAutoMovieMarkRomOvershoot.IEntries,
  ): IAutoMovieMark[] {
    const marks: IAutoMovieMark[] = [];
    for (const entry of entries) {
      if (entry.overshoot < 0)
        throw new Error(
          `markAutoMovieRomOvershoot: joint ${entry.path} has the overshoot ${entry.overshoot}, not zero or more degrees`,
        );
      if (entry.overshoot === 0) continue;
      marks.push({
        path: `${entry.path}/rom`,
        kind: "rom",
        label: "range overshoot",
        color: 0x556b2f,
        shape: { type: "points", points: [entry.at.x, entry.at.y, entry.at.z] },
        flagged: true,
        anchor: null,
      });
    }
    return marks;
  }

  /**
   * Prepare the swivels at which the end joint of a chain whose mid segment
   * twists distally (a wrist beyond a forearm) cannot take a requested rotation
   * inside its range, as arcs in closed form.
   *
   * The end joint's two free angles are read off where the mid segment points
   * in the requested rotation's frame (`AutoMovieEngineDistalEndSwivelReadings`
   * states the derivation): the abduction by its sine `-d_flexion`, the flexion
   * by the vector `(d_abduction, d_twist)`, every component a sinusoid of the
   * swivel. Each bound of the joint's box therefore refuses the arc where its
   * sinusoid exceeds the margin (`swivelArcs`), as `prepareBoxExcludedSwivels` reads a
   * root joint's box.
   *
   * The arcs say nothing of the mid segment's own twist range: the twist the
   * request leaves it is not a sinusoid of the swivel, though where it meets an
   * end of its range is (`AutoMovieEngineDistalTwistSwivelRange`), and the
   * swivel chosen is the caller's to verify.
   *
   * @param props The end joint and the margin.
   * @returns The reader of the mid segment's direction by swivel: the refused
   *   arcs merged over a turn, every swivel, or null when the analysis does not
   *   apply (`AutoMovieEngineDistalEndSwivelReadings.prepare`).
   */
  export function prepareDistalEndSwivelArcs(
    props: IDistalEndSwivelArcsProps,
  ): (
    direction: (swivel: number) => IAutoMovieVector3,
  ) => IAutoMovieSwivelArcs.IArc[] | "all" | null {
    const reader: AutoMovieEngineDistalEndSwivelReadings.IReader | null =
      AutoMovieEngineDistalEndSwivelReadings.prepare(props);
    if (reader === null) return (): null => null;
    const { abduction, flexion }: AutoMovieEngineDistalEndSwivelReadings.IReader =
      reader;
    return (
      direction: (swivel: number) => IAutoMovieVector3,
    ): IAutoMovieSwivelArcs.IArc[] | "all" => {
      const {
        onFlexion,
        onAbduction,
        onTwist,
      }: AutoMovieEngineDistalEndSwivelReadings.IReadings =
        reader.read(direction);
      const refusals: IAutoMovieSwivelArcs.ISinusoid[] = [];

      // Abduction, the middle angle: sin a = -d_flexion, inside [lo, hi] within
      // a quarter turn either way.
      if (abduction !== null) {
        const [lo, hi]: readonly [number, number] = abduction;
        const sine: IAutoMovieSwivelArcs.ISinusoid =
          AutoMovieEngineSwivelArcs.scaled(onFlexion, -1);
        if (hi < 90)
          refusals.push({
            ...sine,
            a: sine.a - Math.sin(hi * AutoMovieEngineQuaternion.DEG2RAD),
          });
        if (lo > -90)
          refusals.push(
            AutoMovieEngineSwivelArcs.scaled(
              {
                ...sine,
                a: sine.a - Math.sin(lo * AutoMovieEngineQuaternion.DEG2RAD),
              },
              -1,
            ),
          );
      }

      // Flexion, an outer angle: atan2(d_abduction, d_twist), past the upper end
      // where y cos β - x sin β is positive and past the lower where
      // x sin α - y cos α is, for an interval no wider than a half turn.
      if (flexion !== null) {
        const alpha: number = flexion[0] * AutoMovieEngineQuaternion.DEG2RAD;
        const beta: number = flexion[1] * AutoMovieEngineQuaternion.DEG2RAD;
        refusals.push(
          AutoMovieEngineSwivelArcs.combined(
            onAbduction,
            Math.cos(beta),
            onTwist,
            -Math.sin(beta),
          ),
          AutoMovieEngineSwivelArcs.combined(
            onTwist,
            Math.sin(alpha),
            onAbduction,
            -Math.cos(alpha),
          ),
        );
      }
      const arcs: IAutoMovieSwivelArcs.IArc[] = [];
      for (const refusal of refusals) {
        const arc: IAutoMovieSwivelArcs.IArc | "all" | null =
          AutoMovieEngineSwivelArcs.above(refusal, props.margin);
        if (arc === "all") return "all";
        if (arc !== null) arcs.push(arc);
      }
      return AutoMovieEngineSwivelArcs.union(arcs);
    };
  }

  /** The end joint and the margin. */
  export interface IDistalEndSwivelArcsProps
    extends AutoMovieEngineDistalEndSwivelReadings.IProps {
    /**
     * How far past a bound, in sine or projected units, a reading must lie to
     * be refused; negative keeps the result strictly inside.
     */
    margin: number;
  }

  /**
   * Prepare a certified lower bound, over an interval of swivels, of how far the end
   * joint of a chain whose mid segment twists distally (a wrist beyond a
   * forearm) must miss a requested rotation, degrees.
   *
   * Whatever twist the mid segment takes and wherever in its box the end joint
   * stands, the rotation the chain shows carries the mid segment's world axis
   * `u` to `d(f, a) = (-sin a, cos a sin f, cos a cos f)` in the end joint's
   * basis, with `(f, a)` inside the box
   * (`AutoMovieEngineDistalEndSwivelReadings`), while the requested rotation
   * carries it to `x(s)`, the direction the readings give at swivel `s`. A
   * rotation by an angle moves no unit vector by more than that angle, so the
   * angle between the shown and the requested rotation is at least the angle
   * from `x(s)` to the nearest `d(f, a)` of the box: the spherical distance
   * from a point to a rectangle of latitudes (abduction) and longitudes
   * (flexion) about the flexion axis. Inside the rectangle's longitudes that
   * distance is the abduction's excess past its interval; outside them the
   * nearest point lies on one of the two bounding meridians, where the
   * direction's cosine with the meridian point of abduction `a` is `-x_f sin a
   *
   * - C cos a`, `c = x_a sin e + x_t cos e`, greatest at the abduction nearest
   *   `atan2(-x_f, c)`.
   *
   * `x(s)` circles an axis as the swivel turns, on a circle whose radius is the
   * norm of its sinusoids' cosine (or sine) coefficients, so it moves by at
   * most that radius per unit of swivel and the distance, which changes by no
   * more than its point moves, is bounded over an interval by its value at the
   * middle less the radius times the half width.
   *
   * The bound is lowered by the joints' tolerance
   * (`AutoMovieEngineRomTolerance`), within which a projection onto the box may
   * stand past its ends, so it stays below every miss it bounds.
   *
   * @param props The end joint.
   * @returns The reader of the mid segment's direction by swivel: the bound over
   *   `low` to `high` degrees, never negative; null when the analysis does not
   *   apply (`AutoMovieEngineDistalEndSwivelReadings.prepare`).
   */
  export function prepareDistalEndSwivelMiss(
    props: AutoMovieEngineDistalEndSwivelReadings.IProps,
  ): (
    direction: (swivel: number) => IAutoMovieVector3,
  ) => ((low: number, high: number) => number) | null {
    const reader: AutoMovieEngineDistalEndSwivelReadings.IReader | null =
      AutoMovieEngineDistalEndSwivelReadings.prepare(props);
    if (reader === null) return (): null => null;
    const box: readonly [number, number] = reader.abduction ?? [-90, 90];
    const boxMiss: (x: number, y: number, z: number) => number =
      prepareSphericalBoxMiss(box, reader.flexion);
    return (
      direction: (swivel: number) => IAutoMovieVector3,
    ): ((low: number, high: number) => number) => {
      const {
      onFlexion,
      onAbduction,
      onTwist,
    }: AutoMovieEngineDistalEndSwivelReadings.IReadings =
      reader.read(direction);
      const radius: number = Math.max(
        Math.hypot(onFlexion.b, onAbduction.b, onTwist.b),
        Math.hypot(onFlexion.c, onAbduction.c, onTwist.c),
      );

    // The direction's distance from the box at one swivel, degrees
    // (`sphericalBoxMiss`).
      function at(swivel: number): number {
        const cos: number = Math.cos(
          swivel * AutoMovieEngineQuaternion.DEG2RAD,
        );
        const sin: number = Math.sin(
          swivel * AutoMovieEngineQuaternion.DEG2RAD,
        );
        function value(f: IAutoMovieSwivelArcs.ISinusoid): number {
          return f.a + f.b * cos + f.c * sin;
        }
        const length: number = Math.hypot(
          value(onFlexion),
          value(onAbduction),
          value(onTwist),
        );
        if (length <= 1e-9) return 0;
        const x: number = value(onFlexion) / length;
        const y: number = value(onAbduction) / length;
        const z: number = value(onTwist) / length;
        return boxMiss(x, y, z);
      }
      return (low: number, high: number): number =>
      Math.max(
        0,
        at((low + high) / 2) -
          (radius * (high - low)) / 2 -
          AutoMovieEngineRomTolerance,
      );
    };
  }

  /**
   * Prepare the swivel nearest a desired one at which a chain whose mid segment twists
   * distally (an arm) can take a requested end rotation: outside the arcs its
   * end joint's box refuses (`prepareDistalEndSwivelArcs`) and where the twist the
   * rotation leaves the mid segment lies inside its range
   * (`AutoMovieEngineDistalTwistSwivelRange`).
   *
   * The admissible swivels are a union of intervals whose ends are the refused
   * arcs' ends and the twist range's breakpoints, so the admissible swivel
   * nearest the desired one is the desired one itself or one of those ends:
   * each is tested, a breakpoint a step of `APART` either side of itself since
   * the admission changes there, and the nearest admitted is returned (the
   * admissible swivel nearest the desired one, Tolani, Goswami and Badler 2000,
   * section 3.2.4). When none is admitted (no swivel lets the joints take the
   * rotation exactly, or the twist analysis is not given) the result is the
   * swivel outside the refused arcs nearest the desired one, the candidate the
   * box alone gives. The caller verifies the returned swivel by its own score.
   *
   * @param arcs The swivels the end joint's box refuses, merged
   *   (`swivelArcs.union`), or every swivel.
   * @param range The twist range's breakpoints and admission; null when that
   *   analysis does not apply.
   * @returns The reader of the desired swivel, degrees: the swivel, degrees in
   *   any turn; null when the box refuses every swivel.
   */
  export function prepareDistalEndSwivelNearest(
    arcs: readonly IAutoMovieSwivelArcs.IArc[] | "all",
    range: AutoMovieEngineDistalTwistSwivelRange.IRange | null,
  ): (desired: number) => number | null {
    const outside: (desired: number) => number | null =
      AutoMovieEngineSwivelArcs.prepareNearest(arcs);
    if (arcs === "all" || range === null) return outside;
    // Hoisted function declarations do not see the narrowing above.
    const refusals: readonly IAutoMovieSwivelArcs.IArc[] = arcs;
    const twist: AutoMovieEngineDistalTwistSwivelRange.IRange = range;
    const candidates: number[] = [];
    for (const arc of arcs) candidates.push(arc.from, arc.to);
    for (const at of range.breaks)
      candidates.push(at - NEAREST_SWIVEL_APART, at + NEAREST_SWIVEL_APART);

    // Strictly inside a refused arc; an arc's own end is the box's bound, kept
    // inside the box by the caller's margin.
    function refused(swivel: number): boolean {
      const at: number = swivel - 360 * Math.floor(swivel / 360);
      return refusals.some(
        (arc: IAutoMovieSwivelArcs.IArc): boolean =>
          arc.from < at && at < arc.to,
      );
    }
    function admitted(swivel: number): boolean {
      return !refused(swivel) && twist.admits(swivel);
    }
    return (desired: number): number | null => {
      const plain: number | null = outside(desired);
      if (plain === null) return plain;
      if (admitted(desired)) return desired;
      function apart(swivel: number): number {
        const turn: number = swivel - desired;
        return Math.abs(turn - 360 * Math.round(turn / 360));
      }
      let nearest: number | null = null;
      for (const swivel of candidates) {
        if (nearest !== null && apart(swivel) >= apart(nearest)) continue;
        if (admitted(swivel)) nearest = swivel;
      }
      return nearest ?? plain;
    };
  }

  /**
   * Prepare the swivels at which a joint with one immobile axis can take the rotation
   * asked of it, in closed form.
   *
   * A joint whose range leaves one clinical axis immobile (an ankle's axial
   * twist) has two degrees of freedom, so of a requested three-degree rotation
   * the chain's swivel must supply the third: the joint takes the rotation
   * exactly only where the rotation demanded of it reads that axis at its
   * neutral. For a demanded rotation that is a fixed rotation turned about a
   * fixed axis by the swivel, the reading is a sinusoid's root
   * (`swivelJointReadings`): the middle angle `asin(s)` is neutral where `s -
   * sin n` vanishes, and an outer angle `atan2(y, x)` is neutral, in the
   * principal chart or the alternate one a half turn on, where `y cos n - x sin
   * n` vanishes. There are at most two such swivels (`swivelArcs.roots`),
   * Tolani, Goswami and Badler's analytic treatment of a joint limit as a
   * function of the swivel (2000, Graphical Models 62).
   *
   * The roots are candidates, not certificates: the joint's two free axes may
   * still lie outside their intervals there, and a reading inside the
   * decomposition's gimbal band is pinned instead, so the caller scores each
   * and keeps a candidate only when its own measure finds the rotation met.
   *
   * @param props The joint.
   * @returns The reader of the rotation demanded of it by swivel: the candidate
   *   swivels, degrees in [0, 360), none when the axis never reads neutral; null
   *   when the joint has no range, a swing-twist gate, or not exactly one
   *   immobile axis, so this analysis does not apply.
   */
  export function prepareImmobileAxisSwivels(
    props: IImmobileAxisSwivelsProps,
  ): (rotation: (swivel: number) => IAutoMovieQuaternion) => number[] | null {
    const constraint: IAutoMovieJointConstraint | null = props.constraint;
    if (constraint === null) return (): null => null;
    if (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
      return (): null => null;
    const immobile: AutoMovieEngineSwivelJointReadings.Axis[] =
      AutoMovieEngineSwivelJointReadings.AXES.filter(
        (axis: AutoMovieEngineSwivelJointReadings.Axis): boolean =>
          constraint[axis] === null,
      );
    if (immobile.length !== 1) return (): null => null;
    const axis: AutoMovieEngineSwivelJointReadings.Axis = immobile[0]!;

    // The axis's clinical zero as the rest-relative angle the entries read.
    const neutral: number =
      AutoMovieEngineSwivelJointReadings.rig(
        { min: 0, max: 0 },
        props.frame?.[axis],
      )[0] * AutoMovieEngineQuaternion.DEG2RAD;
    const sine: number = Math.sin(neutral);
    const readOf: ReturnType<typeof AutoMovieEngineSwivelJointReadings.prepareOf> =
      AutoMovieEngineSwivelJointReadings.prepareOf(props.basis);
    return (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ): number[] | null => {
      const read: AutoMovieEngineSwivelJointReadings.IRead =
        readOf(rotation)[axis];
      return AutoMovieEngineSwivelArcs.roots(
        read.type === "middle"
          ? { ...read.sine, a: read.sine.a - sine }
          : AutoMovieEngineSwivelArcs.combined(
              read.y,
              Math.cos(neutral * read.turn),
              read.x,
              -Math.sin(neutral * read.turn),
            ),
      );
    };
  }

  /**
   * Why the analytic arm IK cannot articulate one arm chain of `skeleton`, or
   * `null` when it can.
   *
   * `AutoMovieEngineHumanoidJointAxes` puts the arm's flexion on local +Y
   * because the canonical humanoid rests in the VRM T-pose with its arms along
   * local ±X. On a rig whose forearm rests along that flexion axis, such as
   * arms hanging along −Y, elbow flexion only rolls the forearm about its own
   * length: the hand never moves, the chain has one reachable radius instead of
   * a shell, and no reach can be solved. This function reports that rig, naming
   * the lower arm and both directions in `reason`.
   *
   * The test reads the rig, not a pose name, because a retargeted quadruped's
   * front legs ride the arm chains and may legitimately rest along −Y. Callers
   * therefore ask it only where an arm verb is performed: the perform-shot gate
   * refuses the verb with this reason, and {@link prepareReachPose} gives `null`.
   *
   * `null` also answers every case that is not this fault: a missing hand, a
   * hand not parented to the lower arm (its rest offset is then not in the
   * elbow's frame), a zero-length forearm, and an axis table with no or a
   * zero-length elbow flexion axis. {@link prepareReachPose} reports the structural
   * cases itself as a chain it cannot measure.
   *
   * @param skeleton Rig whose arm chain is read; only rest offsets are used.
   * @param side Which arm to test.
   * @param jointAxes Per-bone clinical axes; defaults to
   *   `AutoMovieEngineHumanoidJointAxes`, the table every arm computation
   *   applies, under any axes the lower arm declares itself.
   */
  export function armChainFault(
    skeleton: IAutoMovieSkeleton,
    side: "left" | "right",
    jointAxes: Partial<
      Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
    > = AutoMovieEngineHumanoidJointAxes,
  ): IAutoMovieArmChainFault | null {
    const lowerName: AutoMovieHumanoidBone =
      side === "left" ? "leftLowerArm" : "rightLowerArm";
    const handName: AutoMovieHumanoidBone =
      side === "left" ? "leftHand" : "rightHand";

    const hand: IAutoMovieBone | undefined = skeleton.bones.find(
      (bone: IAutoMovieBone): boolean => bone.bone === handName,
    );
    if (hand === undefined || hand.parent !== lowerName) return null;

    // The mid joint's articulation is applied INSIDE the bone's rest rotation
    // (`worldRot = parentWorld · rest · articulation`), so it rotates the hand's
    // rest offset directly: both vectors are read in that one bone-local frame.
    const fore: IAutoMovieVector3 = hand.rest.translation;
    const foreLength: number = AutoMovieEngineVector3.length(fore);
    if (foreLength < 1e-6) return null;

    const flexion: IAutoMovieVector3 | undefined =
      AutoMovieEngineKinematics.skeletonJointAxes(skeleton, jointAxes)[
        lowerName
      ]?.flexion;
    if (flexion === undefined) return null;
    const hingeLength: number = AutoMovieEngineVector3.length(flexion);
    if (hingeLength < 1e-6) return null;

    const sine: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.normalize(flexion),
        AutoMovieEngineVector3.normalize(fore),
      ),
    );
    if (sine >= PARALLEL_SINE) return null;

    return {
      side,
      bone: lowerName,
      reason:
        `${lowerName} cannot bend this arm: its flexion axis (${axisText(flexion)}) is parallel to the ` +
        `forearm's own rest direction (${axisText(fore)}), so elbow flexion rolls the forearm along its ` +
        `length and never moves the hand. The humanoid arm axes place flexion off the bone's length for a ` +
        `rig resting in the canonical T-pose (arms along local ±X); an arm resting ALONG its flexion axis ` +
        `has no reach shell, only a fixed radius, so no arm IK pose can be solved for it.`,
    };
  }

  /**
   * Prepare the recovery of a joint's flexion, abduction and twist, in degrees, from its
   * bone-local rotation: the inverse of {@link prepareJointToQuaternion} for the same
   * `axes` and `frame`. IK solvers compute quaternions and lower them through
   * this into the angles a pose carries.
   *
   * Changing basis by `M = [flexion | abduction | twist]` turns a proximal
   * twist's `qTwist · qAbduction · qFlexion` into `Rz·Ry·Rx` and a distal
   * twist's `qAbduction · qFlexion · qTwist` into `Ry·Rx·Rz`. The explicit
   * clinical order `qFlexion · qAbduction · qTwist` uses `Rx·Ry·Rz`. The
   * inverse reads each matrix from dot products of the axes with the rotated
   * axes. At the gimbal (middle angle ±90°), only one combination of the outer
   * angles is determined. The inverse pins flexion for a legacy proximal twist,
   * abduction for a legacy distal twist, and twist for the explicit clinical
   * order to zero, preserving the observable combination. The pin holds within
   * a projected cosine of the square root of the unit roundoff, about 1.5e-8,
   * where the two outer angles are otherwise rounding noise and the pinned
   * angles rebuild the rotation within 1e-7 radian. A left-handed basis, such
   * as the default (`flexion × abduction = −twist`), is extracted against
   * `−twist` and the twist sign restored, so the round trip holds for any
   * orthonormal basis.
   *
   * `frame` lifts the rest-relative angles to clinical ones, `clinical = sign ·
   * r
   *
   * - Neutral`. A `domain`with a non-null constraint also considers the
   *   rotation's second Euler chart,`(f + 180, 180 − a, t + 180)`for proximal
   *   twist and flexion-abduction-twist, and`(180 − f, a + 180, t + 180)` for a
   *   distal one, and the full-turn alias of each angle nearest the
   *   constraint's range. The candidate with the least {@link prepareJointRomOvershoot}
   *   wins, the principal chart on a tie. Every candidate is the same rotation,
   *   so a pose no chart can hold keeps its overshoot instead of being
   *   clamped.
   *
   * Throws on an invalid axis basis (see {@link normalizeJointAxes}). A non-unit
   * quaternion is read as its rotation matrix, which is only a rotation for a
   * unit quaternion.
   *
   * @param axes Clinical axis basis; defaults to
   *   `AutoMovieEngineDefaultJointAxes`.
   * @param frame Rest frame lifting rest-relative angles to clinical ones;
   *   omitted, the angles stay rest-relative.
   * @param domain Bone and resolved ROM that choose among equivalent charts;
   *   omitted or with a `null` constraint, the principal chart is returned.
   * @returns The reader of a bone-local articulation rotation; unit length
   *   expected.
   */
  export function prepareDecomposeJointRotation(
    axes: IAutoMovieJointAxes = AutoMovieEngineDefaultJointAxes,
    frame?: IAutoMovieRestFrame,
    domain?: IAutoMovieJointRotationDomain,
  ): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
    // The extraction lives in the joint rotation's own preparation, which a
    // solver calls directly on a basis it normalized once; this entry admits the
    // basis.
    return AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      AutoMovieEngineKinematics.normalizeJointAxes(
        axes,
        "decomposeJointRotation axes",
      ),
      frame,
      domain,
    );
  }

  /**
   * Prepare the conversion of a joint's clinical flexion, abduction and twist, in degrees, into
   * one bone-local rotation quaternion.
   *
   * Flexion turns about `axes.flexion` (default local X, sagittal), abduction
   * about `axes.abduction` (default Z, frontal) and twist about `axes.twist`
   * (default Y, the bone's long axis). The composition follows
   * `axes.twistPlacement`. A proximal twist, the default, turns the swing axes
   * with it, as the head turns below its nodding joint:
   *
   *     q = qTwist · qAbduction · qFlexion
   *
   * A distal twist turns the moved segment about its own long axis before the
   * swing, as the forearm pronates beyond the elbow, so a pose without twist is
   * the same rotation in either placement:
   *
   *     q = qAbduction · qFlexion · qTwist
   *
   * A declared flexion-abduction-twist order takes precedence over twist
   * placement and uses the rig's clinical vectors in the ISB hip sequence
   * (https://www.isbweb.org/standards/hip.pdf, Hip Order of Rotation):
   *
   *     q = qFlexion · qAbduction · qTwist
   *
   * `axes` lets a rig whose bone frames are not aligned to the clinical planes
   * keep flexion sagittal, such as a T-pose arm that needs flexion about Y. A
   * `null` angle contributes no rotation. With a `frame`, each angle is read as
   * clinical and mapped to the rig's rest-relative angle, `r = (clinical −
   * neutral) / sign`, so one clinical convention serves both sides of a
   * mirrored rig. {@link prepareDecomposeJointRotation} is the inverse for the same
   * `axes` and `frame`.
   *
   * Throws on an invalid axis basis (see {@link normalizeJointAxes}).
   *
   * @param axes Clinical axis basis; defaults to
   *   `AutoMovieEngineDefaultJointAxes`.
   * @param frame Rest frame mapping clinical angles to rest-relative ones;
   *   omitted, the angles are already rest-relative.
   * @returns The reader of clinical angles in degrees; `null` axes are at rest.
   */
  export function prepareJointToQuaternion(
    axes: IAutoMovieJointAxes = AutoMovieEngineDefaultJointAxes,
    frame?: IAutoMovieRestFrame,
  ): AutoMovieEngineKinematicsJointRotation.IComposer {
    return AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      AutoMovieEngineKinematics.normalizeJointAxes(
        axes,
        "jointToQuaternion axes",
      ),
      frame,
    );
  }

  /**
   * Index a skeleton's parent-child topology once, for forward-kinematics work
   * repeated over many poses of the same skeleton.
   *
   * `roots` lists the bones without a parent and `children` each bone's
   * children, both in declaration order. `reachableBones` holds every bone
   * whose parent chain ends at such a root: a bone whose parent is undeclared,
   * or whose chain is a cycle, is never entered from a root and is absent. The index is a snapshot; it holds the
   * skeleton's bone objects, so a caller that later changes `skeleton.bones`
   * must build a new one. Duplicate bone names throw before traversal because
   * one identity cannot own two parent links or two rest transforms.
   *
   * @param skeleton Rig to index; read, never modified.
   */
  export function indexSkeletonTopology(
    skeleton: IAutoMovieSkeleton,
  ): IAutoMovieSkeletonTopology {
    const roots: IAutoMovieBone[] = [];
    const children: (IAutoMovieBone[] | undefined)[] = [];
    const named: boolean[] = [];
    for (const bone of skeleton.bones) {
      const index: number = AutoMovieEngineBoneIndex[bone.bone];
      if (named[index] === true)
        throw new Error(`Skeleton topology has duplicate bone "${bone.bone}".`);
      named[index] = true;
      if (bone.parent === null) {
        roots.push(bone);
        continue;
      }
      const parent: number = AutoMovieEngineBoneIndex[bone.parent];
      const siblings: IAutoMovieBone[] = children[parent] ?? [];
      siblings.push(bone);
      children[parent] = siblings;
    }
    const reachableBones: AutoMovieHumanoidBone[] = [];
    function walk(bone: IAutoMovieBone): void {
      reachableBones.push(bone.bone);
      for (const child of children[AutoMovieEngineBoneIndex[bone.bone]] ?? [])
        walk(child);
    }
    for (const root of roots) walk(root);
    return { roots, children, reachableBones };
  }

  /**
   * Prepare two-bone arm IK whose mid joint bends only about its own flexion hinge, with
   * the chain root's free swivel spent on the rig's range of motion.
   *
   * The elbow rotates by `θ` about `hinge` alone, so its abduction and twist
   * decompose to zero, which is what an elbow's immobile axes require, and the
   * bend plane is the hinge's own plane. Splitting the far segment into the part
   * along the hinge and the part it swings gives the root-to-effector span
   *
   *     |m(θ)|² = k + α·cos θ + β·sin θ
   *
   * So the span equals the target distance where `R·cos(θ − φ) = distance² − k`,
   * with `R = hypot(α, β)` and `φ = atan2(β, α)`: an arccos whose two roots are
   * the chain's two bend branches. A target outside the reachable span takes the
   * fully extended or fully folded root, so the effector stops on the reachable
   * shell along the line to the target. A root outside the mid joint's own
   * `range` stops at the nearer limit in the same way, the effector resting on
   * the legal shell along that line and the result reporting the `shortfall`; of
   * two branches the one stopping nearer the target is swept, because a candidate
   * past the hinge's limit would be clamped by the caller afterwards and land
   * somewhere no candidate was scored at.
   *
   * The root joint first aims `m(θ)` at the target, then any extra rotation about
   * `m(θ)` leaves the effector where it is. The function sweeps that swivel in
   * `SWIVEL_STEP` increments on each branch, ordering candidates by the least
   * `overshoot` (legal, zero, ahead of any other exactly; two positive ones tied
   * within the decomposition's rounding, 1e-9 degree), then the least
   * `deviation`, both from `score`. Every local minimum of a sweep is then
   * refined between its neighbouring steps by Brent's method under the same
   * ordering (`refineHingedSwivel`), to the width golden-section search leaves
   * after `REFINEMENTS` passes, and the best of the sweeps and the refinements
   * is returned; a request mirrored left to right refines to the mirrored
   * swivel within that width. So the chosen pose follows a moving target continuously
   * rather than in swivel steps, a legal interval narrower than one step is still
   * found from the dip it leaves in the sweep, and between two basins the truly
   * better one wins rather than the one a sample happened to fall nearer the
   * bottom of. The caller owns the decomposition and the rig's ROM, so the
   * geometry here holds no rig policy.
   *
   * A caller that can certify swivels its score refuses (`excluded`) spares their
   * scoring, and the pose is still the full sweep's. A step is skipped when every
   * swivel within two steps of it is refused, and a step whose bracket, a step
   * either way, is refused is not refined; every other step is scored and
   * compared with its true neighbours, since a step that is not skipped and could
   * be refined has both neighbours scored. When the pruned sweep finds a legal
   * candidate, the full sweep's answer is that candidate: a refused swivel, a
   * step or a refinement inside a refused bracket, is never legal, so it can
   * never be ahead of a legal candidate (legality is compared exactly); every
   * legal candidate of the full sweep is a scored step or the refinement of a
   * step that is scored with the same neighbours, so it is the same candidate in
   * both; and the ordering among legal candidates, met in the same order, is the
   * same. When the pruned sweep finds none, the full sweep decides, so a chain
   * that cannot reach legally still returns its least overshoot.
   *
   * A cold fit with `closed` candidates and no `tie` or `minimum` scores them
   * alone and returns the best when it is legal and `met` accepts it: where a
   * requested term is met only at isolated swivels, those are the whole
   * admissible set and no search can add to it.
   *
   * A cold fit with a `pole` and no `tie` or `minimum` searches locally from it
   * (`hingedSwivelPole`) and returns a legal result without the sweep, so it
   * follows the bend hint rather than jumping to a far, marginally better
   * swivel.
   *
   * A cold fit whose caller certifies that no candidate can pass `met` (`unmet`)
   * skips the pole start, whose result `met` would refuse.
   *
   * Each limit of the root joint is a sinusoid of the swivel, so its feasible
   * swivels are intervals in closed form, and the caller's refusal (`excluded`)
   * is their complement (Tolani, Goswami and Badler 2000, section 3.2.3). A cold
   * fit whose refusal covers every swivel of every swept branch has no legal
   * candidate, and its answer is the least overshoot: on each branch the best of
   * the swivels at which a limit is least violated (`least`, in closed form)
   * starts the local search of the full score (`hingedSwivelPole`), and the
   * better branch result answers, with no sweep. Without `least` the sweep
   * decides as before.
   *
   * A caller continuing a fit of a nearby target (`near`) skips the sweep: a
   * `closed` candidate less than a step from the seed answers when legal and met
   * (`hingedSwivelNear`), and otherwise the seed's branch, its swivel refined
   * within one step either way by the same Brent search under the same
   * ordering, to the seed's `tolerance` (`IAutoMovieSwivelNear`). Every result
   * names its branch and swivel, the seed a nearby fit continues from. If
   * dividing a positive subnormal tolerance by the initial bracket width
   * underflows, the difference of logarithms keeps the mathematically finite
   * refinement count finite; ordinary ratios retain their original expression. A
   * placed pole (`IProps.placed`, a place the law's own elbow search chose)
   * answers at the pole where it is legal. Otherwise a continued fit walks from
   * its seed toward the pole and stops at the edge of the legal interval the seed
   * lies in, and a cold fit takes the legal swivel nearest the pole on any
   * branch, walking out from it both ways; each edge is found by swivel steps and
   * bisection on the candidate's legality. Only where no swivel is legal does the
   * sweep decide. A continued fit never leaves its seed's branch: where the
   * branch holds no legal closed-form candidate, the seed is refined as any
   * other, and its caller's course decides whether that continuation stands. With
   * certified global score minima and no second key, the first scored coarse
   * candidate ends a cold search only if its actual two keys equal both minima
   * exactly. No later candidate can be strictly ahead, so the original candidate
   * and complete-tie seed are preserved; later coarse candidates cannot use this
   * shortcut because earlier refinements precede them.
   *
   * Returns `null` for a degenerate chain: a mid or end offset shorter than
   * `1e-6`, a target within `1e-6` of the chain root, a hinge shorter than
   * `1e-6`, or `R` below `1e-9`, a hinge parallel to the far segment that cannot
   * change the span (armChainFault reports that rig).
   */
  export function prepareHingedArmArticulation(
    fixed: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationFixed,
  ): IHingedArmSolve {
    const better: (a: IHingedArmScored, b: IHingedArmScored) => boolean =
      prepareHingedSwivelAhead(fixed.tie);

    // The sweep, with or without the steps `excluded` refuses
    // (`hingedSwivelSwept`). With a certified bound, branch and bound gives the
    // same choice from fewer scored steps (`hingedSwivelBounded`); the
    // first-candidate certificate is the full sweep's own, so it is tested on
    // that same candidate first, and the bounded sweep decides every other
    // case, where the full sweep makes no use of the certificate either.
    const minimum: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationPropsMinimum | undefined =
      fixed.minimum;
    const certified: ((candidate: IHingedArmScored) => boolean) | undefined =
      fixed.tie === undefined && minimum !== undefined
        ? (candidate: IHingedArmScored): boolean =>
            candidate.overshoot === minimum.overshoot &&
            candidate.deviation === minimum.deviation &&
            readExactHingedSwivelDeviation(candidate) === minimum.deviation
        : undefined;
    const refine: (
      probe: (angle: number) => IHingedArmScored,
      angle: number,
    ) => IHingedArmScored = prepareRefineHingedSwivel<IHingedArmScored>(
      better,
      AutoMovieEngineHingedArmSwivel.REFINEMENTS,
    );
    const sweepSwept: (
      branches: readonly IHingedSwivelSweptBranch<IHingedArmScored>[],
    ) => IHingedSwivelSweepResult<IHingedArmScored> =
      prepareHingedSwivelSweep<IHingedArmScored>({
        better,
        refine,
        ...(certified === undefined ? {} : { certified }),
      });
    const sweepBounded: (
      props: IHingedSwivelBoundedSweepProps<IHingedArmScored>,
    ) => IHingedSwivelBoundedSweepResult<IHingedArmScored> =
      prepareBoundedHingedSwivelSweep<IHingedArmScored>({
        better,
        refine,
        ...(fixed.tie === undefined ? {} : { tie: fixed.tie }),
      });
    const searchLeast: (
      props: IHingedSwivelPoleSearchProps<IHingedArmScored>,
    ) => IHingedArmScored | null =
      prepareHingedSwivelPoleSearch<IHingedArmScored>({
        better,
        refine,
        step: AutoMovieEngineHingedArmSwivel.STEP,
      });
    const searchPole: (
      props: IHingedSwivelPoleSearchProps<IHingedArmScored>,
    ) => IHingedArmScored | null =
      prepareHingedSwivelPoleSearch<IHingedArmScored>({
        better,
        refine,
        step: AutoMovieEngineHingedArmSwivel.STEP,
        ...(fixed.direct === true ? { direct: true } : {}),
      });
    const continueNear: (
      props: IHingedSwivelNearProps<IHingedArmScored>,
    ) => IHingedArmScored = prepareHingedSwivelNear<IHingedArmScored>(better);
    return <Branch = undefined>(
      props: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps<Branch>,
    ): IAutoMovieHingedArticulation | null => {
    // The bend branches toward the target, each stopped inside the mid joint's
    // own range (`AutoMovieEngineHingedArmSwivel.prepare`): a hinge angle outside the range
    // stops at the nearer limit, so the effector rests on the legal shell along
    // the line to the target, as it does on the geometric shell. Of two
    // branches the one stopping nearer the target is kept; branches inside the
    // range stop nowhere and tie.
      const branched: IAutoMovieHingedArmSwivel.IStop[] | null =
      props.prepared.branches();
      if (branched === null) return null;
    // A hoisted function declaration does not see the narrowing above.
      const found: IAutoMovieHingedArmSwivel.IStop[] = branched;
      const stops: IHingedArmBranch[] = found
      .map(
        (
          stop: IAutoMovieHingedArmSwivel.IStop,
          branch: number,
        ): IHingedArmBranch => ({
          ...stop,
          branch,
        }),
      )
      .filter(
        (
          stop: IHingedArmBranch,
          index: number,
          all: IHingedArmBranch[],
        ): boolean =>
          all.findIndex(
            (other: IHingedArmBranch): boolean => other.theta === stop.theta,
          ) === index,
      );
      const shortfall: number = Math.min(
        ...stops.map((stop: IHingedArmBranch): number => stop.shortfall),
      );
    // The candidates of one branch: the chain posed at its hinge angle and a
    // swivel (`IAutoMovieHingedArmSwivel.IPreparedTarget.pose`), scored, and named by both so the chosen
    // one can seed a nearby fit.
      const prober = (
      stop: IHingedArmBranch,
      posed: IAutoMovieHingedArmSwivel.IPoseResult,
    ): ((angle: number) => IHingedArmScored) => {
        const certified: ((swivel: number) => boolean) | undefined =
        props.certify?.(posed);
        const given: Branch = props.branch?.(posed) as Branch;
        return (angle: number): IHingedArmScored => {
          const { upper, lower } = posed(angle);
          const scored: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationPropsScoreResult =
          props.score(upper, lower, angle, certified, given);
          const deferred: IHingedSwivelDeferredScore =
          settleHingedSwivelScore(scored);

        // A score that bounds its overshoot from below (`floor`) keeps the
        // overshoot itself unread until a comparison or a legality test asks
        // for it (`hingedSwivelAhead`).
          if (scored.floor !== undefined)
          return {
            upper,
            lower,
            shortfall: stop.shortfall,
            swivel: angle,
            branch: stop.branch,
            get overshoot(): number {
              return scored.overshoot;
            },
            floor: scored.floor,
            positive: scored.positive,
            deviation: scored.deviation,
            exact: deferred.exact,
            tiebreak: deferred.tiebreak,
          };

        // Every candidate has the same members, its deferred readings settled
        // where it is made (`hingedSwivelAhead.settle`), rather than a copy of
        // the score's own record.
          return {
            upper,
            lower,
            shortfall: stop.shortfall,
            swivel: angle,
            branch: stop.branch,
            overshoot: scored.overshoot,
            deviation: scored.deviation,
            exact: deferred.exact,
            tiebreak: deferred.tiebreak,
          };
        };
      };
      function sweep(
      swept: readonly IHingedArmSweep[],
      bounds: readonly ((low: number, high: number) => number)[] | null,
      excluding: boolean,
    ): IHingedArmArticulationSweepResult {
        const branches: readonly IHingedArmSweep[] = excluding
          ? swept
          : swept.map(
              (branch: IHingedArmSweep): IHingedArmSweep => ({
                ...branch,
                refused: null,
              }),
            );
        if (bounds === null) return sweepSwept(branches);
        if (certified !== undefined) {
          const opening: IHingedArmArticulationOpening =
          firstHingedSwivelSweptCandidate<IHingedArmScored>(branches);
          if (opening.candidate !== null && certified(opening.candidate))
          return { chosen: opening.candidate, skipped: opening.skipped };
        }
      // A seed the caller holds (`incumbent`), scored on its own swept branch:
      // where it is legal, its exact deviation starts the bounded visit's stop.
        let incumbent: number | undefined;
        const seed: IAutoMovieSwivelSeed | undefined = props.incumbent;
        if (seed !== undefined) {
          const on: IHingedArmSweep | undefined = branches.find(
            (branch: IHingedArmSweep): boolean => branch.branch === seed.branch,
          );
          if (on !== undefined) {
            const candidate: IHingedArmScored = on.probe(seed.swivel);
            if (candidate.overshoot === 0)
            incumbent = readExactHingedSwivelDeviation(candidate);
          }
        }
        return sweepBounded({
        ...(incumbent === undefined ? {} : { incumbent }),
        branches: branches.map(
          (
            branch: IHingedArmSweep,
            at: number,
          ): IHingedSwivelBoundedBranch<IHingedArmScored> => ({
            probe: branch.probe,
            steps: branch.steps,
            refined: branch.refined,
            refused: branch.refused,
            bound: bounds[at]!,
          }),
        ),
      });
      }
    // A chosen candidate's result, with its own branch's shortfall when continued.
    // The caller reads the answer's branch at its swivel once (`IProps.chosen`).
      function answer(
      chosen: IHingedArmScored,
      at: number = shortfall,
    ): IAutoMovieHingedArticulation {
        props.chosen?.(
          props.prepared.pose(found[chosen.branch]!.theta),
          chosen.swivel,
        );
        return {
        upper: chosen.upper,
        lower: chosen.lower,
        overshoot: chosen.overshoot,
        shortfall: at,
        swivel: chosen.swivel,
        branch: chosen.branch,
        deviation: readExactHingedSwivelDeviation(chosen),
        ...(fixed.tie === undefined
          ? {}
          : { second: readHingedSwivelSecondKey(chosen) }),
      };
      }

    // A placed pole (`IProps.placed`) is the answer where it is legal, and
    // otherwise the legal swivel nearest it: the mid joint keeps as close to
    // the place the law's own search chose as the ranges and obstructions
    // allow (Tolani, Goswami and Badler 2000, section 3.2.4), instead of the
    // sweep's best swivel anywhere, which leaves the place for the far side
    // and snaps back when the place turns legal again.
      function legal(candidate: IHingedArmScored): boolean {
        return (
        candidate.overshoot === 0 &&
        (props.met === undefined || props.met(candidate.upper, candidate.lower))
      );
      }
    // The legal swivel nearest `to` walking from `from` along the shorter
    // turn: `to` itself where every step is legal, the legality edge, found by
    // bisection, where a step is not; null where `from` itself is not legal.
      function walkToward(
      probe: (angle: number) => IHingedArmScored,
      from: number,
      to: number,
    ): IPlacedEdge | null {
        if (!legal(probe(from))) return null;
        const turn: number = to - from - 360 * Math.round((to - from) / 360);
        const sign: number = turn < 0 ? -1 : 1;
        const length: number = Math.abs(turn);
        let inside: number = 0;
        for (
        let d: number = AutoMovieEngineHingedArmSwivel.STEP;
        inside < length;
        d += AutoMovieEngineHingedArmSwivel.STEP
      ) {
          const reach: number = Math.min(d, length);
          if (legal(probe(from + sign * reach))) {
            inside = reach;
            continue;
          }
          let outside: number = reach;
          for (let i: number = 0; i < SWIVEL_EDGE_BISECTIONS; ++i) {
            const mid: number = (inside + outside) / 2;
            if (legal(probe(from + sign * mid))) inside = mid;
            else outside = mid;
          }
          break;
        }
        return {
          candidate: probe(from + sign * inside),
          distance: length - inside,
        };
      }

    // The least overshoot of a cold fit no swivel can make legal, or null
    // where the caller's analysis does not certify that or give the starts:
    // on each swept branch, the best of the swivels at which a limit is least
    // violated (`least`) starts a local search of the full score
    // (`hingedSwivelPole`, with nothing refused, since everything is), and the
    // better branch result is the answer.
      function leastOvershoot(
      swept: readonly IHingedArmSweep[],
    ): IHingedArmScored | null {
        const least:
        | ((
            upper: (swivel: number) => IAutoMovieQuaternion,
          ) => readonly number[] | null)
        | undefined = props.least;
        if (least === undefined || props.excluded === undefined) return null;
        if (
        !swept.every((branch: IHingedArmSweep): boolean =>
          branch.refused!(0, 360),
        )
      )
        return null;
        const starts: number[] = [];
        for (const branch of swept) {
          const swivels: readonly number[] | null = least(
            (angle: number): IAutoMovieQuaternion => branch.posed(angle).upper,
          );
          if (swivels === null || swivels.length === 0) return null;
          let best: IHingedArmScored | null = null;
          for (const angle of swivels) {
            const candidate: IHingedArmScored = branch.probe(angle);
            if (best === null || better(candidate, best)) best = candidate;
          }
          starts.push(best!.swivel);
        }
        return searchLeast({
        branches: swept.map(
          (
            branch: IHingedArmSweep,
          ): IHingedSwivelPoleBranch<IHingedArmScored> => ({
            probe: branch.probe,
            refused: null,
          }),
        ),
        pole: (at: number): number | null => starts[at] ?? null,
      });
      }

    // A continued fit refines its seed on the seed's branch alone.
      if (props.near !== undefined) {
        const near: IAutoMovieSwivelNear = props.near;
        if (near.tolerance <= 0)
        throw new Error("A continued fit needs a positive tolerance");
        const branch: number = Math.min(near.branch, found.length - 1);
        const stop: IHingedArmBranch = { ...found[branch]!, branch };
        const posed: (
        swivel: number,
      ) => AutoMovieEngineHingedArmSwivel.IPoseResult = props.prepared.pose(
        stop.theta,
      );

      // A continued placed fit answers at its pole where the pole is legal,
      // and otherwise follows it from the seed within the legal interval the
      // seed lies in, stopping at that interval's edge: the elbow holds the
      // edge it reached while the pole crosses a refused arc, rather than
      // leaving for the far side (Tolani, Goswami and Badler 2000, section
      // 3.2.4, the feasible swivel nearest the desired one). A seed no longer
      // legal is refined as any other.
        if (fixed.placed === true && props.pole !== undefined) {
          const target: number | null = props.pole(posed);
          const probe: (angle: number) => IHingedArmScored = prober(
            stop,
            posed,
          );
          if (target !== null) {
            const at: IHingedArmScored = probe(target);
            if (legal(at)) return answer(at, at.shortfall);
          }
          const followed: IPlacedEdge | null =
          target === null ? null : walkToward(probe, near.swivel, target);
          if (followed !== null)
          return answer(followed.candidate, followed.candidate.shortfall);
        }

      // The search is centred on the admissible swivel nearest the seed where
      // the caller knows it (`nearest`), taken in the seed's own turn: the
      // seed itself while it stays admissible. A closed-form candidate inside
      // that bracket answers when legal and met (`hingedSwivelNear`); the
      // start is refined otherwise.
        const nearestSwivel: number | null =
        props.nearest === undefined ? null : props.nearest(posed, near.swivel);
        const turn: number =
        nearestSwivel === null ? 0 : nearestSwivel - near.swivel;
        const delta: number = turn - 360 * Math.round(turn / 360);
        const met:
        | ((
            upper: IAutoMovieQuaternion,
            lower: IAutoMovieQuaternion,
          ) => boolean)
        | undefined = props.met;
        const seeded: IHingedArmScored = continueNear({
        probe: prober(stop, posed),
        near,
        ...(delta === 0 ? {} : { start: near.swivel + delta }),
        ...(props.closed !== undefined &&
        fixed.tie === undefined &&
        fixed.minimum === undefined
          ? { closed: props.closed(posed) }
          : {}),
        ...(met === undefined
          ? {}
          : {
              met: (candidate: IHingedArmScored): boolean =>
                met(candidate.upper, candidate.lower),
            }),
      });
        return answer(seeded, seeded.shortfall);
      }

    // The branches every later stage reads: those of the least shortfall, each
    // with its poser, scorer and certified refusal. The steps a pruned sweep
    // scores stand in the branch's own lists, where the full sweep that may
    // follow reads them.
      const swept: readonly IHingedArmSweep[] = stops
      .filter((stop: IHingedArmBranch): boolean => stop.shortfall === shortfall)
      .map((stop: IHingedArmBranch): IHingedArmSweep => {
        const posed: (
          swivel: number,
        ) => AutoMovieEngineHingedArmSwivel.IPoseResult = props.prepared.pose(
          stop.theta,
        );
        return {
          branch: stop.branch,
          posed,
          probe: prober(stop, posed),
          steps: [],
          refined: [],
          refused:
            props.excluded?.(
              (angle: number): IAutoMovieQuaternion => posed(angle).upper,
            ) ?? null,
        };
      });

    // The feasible swivels of the root joint are the intervals its limits
    // leave (Tolani, Goswami and Badler 2000, section 3.2.3), and the caller's
    // certified refusal (`excluded`) is their complement in closed form. Where
    // it refuses every swivel of every swept branch, no candidate is legal and
    // the answer is the least overshoot: searched for locally from the best of
    // the swivels at which each limit is least violated (`least`), instead of
    // by the sweep, which would score every step to find the same basin.
      const infeasible: IHingedArmScored | null = leastOvershoot(swept);
      if (infeasible !== null) return answer(infeasible);

    // The closed-form candidates (`closed`): where a requested term is met only
    // at isolated swivels, those swivels are the whole admissible set, so the
    // best of them, legal and met, is the answer with no search (the analytic
    // swivel of Tolani, Goswami and Badler 2000). A continued fit refines its
    // seed first: where a term is met over an interval of swivels (an arm's
    // rotation under its forearm's twist), the candidate nearest the hint is
    // not the one nearest the fit being continued. Anything less falls through.
      if (
      props.closed !== undefined &&
      fixed.tie === undefined &&
      fixed.minimum === undefined
    ) {
        let best: IHingedArmScored | null = null;
        for (const branch of swept) {
          for (const angle of props.closed(branch.posed) ?? []) {
            const candidate: IHingedArmScored = branch.probe(angle);
            if (best === null || better(candidate, best)) best = candidate;
          }
        }
        if (
        best !== null &&
        best.overshoot === 0 &&
        (props.met === undefined || props.met(best.upper, best.lower))
      )
        return answer(best);
      }

    // The pole start (`hingedSwivelPole`): a legal result is the answer; an
    // overshoot left (range or obstruction) or no side falls to the sweep.
      const unmet:
      | ((
          posed: (swivel: number) => AutoMovieEngineHingedArmSwivel.IPoseResult,
        ) => boolean)
      | undefined = props.unmet;
      if (
      props.pole !== undefined &&
      fixed.tie === undefined &&
      fixed.minimum === undefined &&
      !(
        props.met !== undefined &&
        unmet !== undefined &&
        swept.every((branch: IHingedArmSweep): boolean => unmet(branch.posed))
      )
    ) {
      // A placed pole (`IProps.placed`) is the answer where it is legal, as a
      // continued placed fit's is: the pole itself on each branch, the better
      // of the legal ones, before any local search walks from it. The pole
      // search below would follow the score downhill from a legal pole and
      // leave the place the law's own search chose for one the score prefers,
      // the hand's rotation among it, which that search already weighed.
        if (fixed.placed === true) {
          let held: IHingedArmScored | null = null;
          for (const branch of swept) {
            const target: number | null = props.pole(branch.posed);
            if (target === null) continue;
            const at: IHingedArmScored = branch.probe(target);
            if (legal(at) && (held === null || better(at, held))) held = at;
          }
          if (held !== null) return answer(held);
        }
        const poleOf: NonNullable<typeof props.pole> = props.pole;
        const poled: IHingedArmScored | null = searchPole({
          branches: swept,
          pole: (at: number): number | null => poleOf(swept[at]!.posed),
        });
        if (
        poled !== null &&
        poled.overshoot === 0 &&
        (props.met === undefined || props.met(poled.upper, poled.lower))
      )
        return answer(poled);

      // A placed pole not legal where it lies is answered at the legal swivel
      // nearest it on any branch: each branch walked out from its pole both
      // ways, the nearest edge kept, the better candidate on a tie.
        if (fixed.placed === true) {
          let nearest: IPlacedEdge | null = null;
          for (const branch of swept) {
            const target: number | null = props.pole(branch.posed);
            if (target === null) continue;
            for (const sign of [1, -1]) {
            // The walk starts at the far side of the pole and comes back to
            // it: the first legal step from the far side is the start, and
            // the edge toward the pole the candidate.
              for (
              let d: number = AutoMovieEngineHingedArmSwivel.STEP;
              d <= 180;
              d += AutoMovieEngineHingedArmSwivel.STEP
            ) {
                if (
                nearest !== null &&
                d - AutoMovieEngineHingedArmSwivel.STEP > nearest.distance
              )
                break;
                const from: number = target + sign * d;
                const edge: IPlacedEdge | null = walkToward(
                  branch.probe,
                  from,
                  target,
                );
                if (edge === null) continue;
                if (
                nearest === null ||
                edge.distance < nearest.distance - 1e-9 ||
                (Math.abs(edge.distance - nearest.distance) <= 1e-9 &&
                  better(edge.candidate, nearest.candidate))
              )
                nearest = edge;
                break;
              }
            }
          }
          if (nearest !== null) return answer(nearest.candidate);
        }
      }

    // Pruned, the sweep is the full one whenever it finds a legal candidate;
    // otherwise the full sweep decides.
      const bounds: readonly ((low: number, high: number) => number)[] | null =
      props.bound === undefined
        ? null
        : swept.map(
            (branch: IHingedArmSweep): ((low: number, high: number) => number) =>
              props.bound!(
                (angle: number): IAutoMovieQuaternion =>
                  branch.posed(angle).upper,
                branch.posed,
              ),
          );
      const pruned: IHingedArmArticulationPruned = sweep(
        swept,
        bounds,
        props.excluded !== undefined,
      );
      const chosen: IHingedArmScored | null =
      pruned.chosen !== null &&
      (pruned.chosen.overshoot === 0 || !pruned.skipped)
        ? pruned.chosen
        : sweep(swept, bounds, false).chosen;
    // `branches` is never empty and the full sweep scores 360 candidates, so
    // `chosen` is assigned by here.
      return answer(chosen!);
    };
  }

  /**
   * Prepare the propagation of declared instantaneous local rotation rates
   * through native FK.
   *
   * Every input bone must come from the same current prepareResolvePose snapshot and
   * unchanged unit-rotation rig as topology, including the ancestors of every
   * demanded bone. Root placement must likewise have a unit rotation. Local
   * angular rates are radians per second in the moving bone's frame:
   * localRotation^-1 times its derivative has vector part omega/2. Root rates
   * are in the resolved bones' common frame, with linear velocity at position.
   * A missing local rate is unknown, including on an unlisted pose joint; a
   * producer that proves rest articulation constant supplies an explicit zero.
   *
   * Native FK applies no root/rest scale and holds each rest translation and
   * rest rotation fixed. This entry differentiates precisely that convention.
   * Changing rest transforms, changing axes/rest frames, or an independently
   * scaled/transformed bone snapshot needs a different derivative producer.
   * Missing ancestors/rates return undefined so the owner can retain its
   * generic sampled path. Inputs are read without modification; the successful
   * table and every velocity record are fresh and caller-owned.
   */
  export function prepareResolveAutoMovieBoneRates(
    topology: IAutoMovieSkeletonTopology,
  ): (
    bones: IAutoMovieResolvedBones,
    localBodyAngularRates: readonly (IAutoMovieVector3 | undefined)[],
    root: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsRootRate,
  ) =>
    | (
        | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
        | undefined
      )[]
    | undefined {
    // Every bone, parents first, with its own and its parent's index.
    const links: IRateLink[] = [];
    function list(bone: IAutoMovieBone, parent: number): void {
      const index: number = AutoMovieEngineBoneIndex[bone.bone];
      links.push({ bone: bone.bone, index, parent });
      for (const child of topology.children[index] ?? []) list(child, index);
    }
    for (const bone of topology.roots) list(bone, -1);
    return (
      bones: IAutoMovieResolvedBones,
      localBodyAngularRates: readonly (IAutoMovieVector3 | undefined)[],
      root: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsRootRate,
    ):
      | (
          | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
          | undefined
        )[]
      | undefined => {
      const resolved: (
        | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
        | undefined
      )[] = [];
      for (const link of links) {
        // A bone below one the snapshot lacks is never visited.
        const parentRate:
          | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
          | undefined = link.parent < 0 ? root : resolved[link.parent];
        if (parentRate === undefined) continue;
        const bone: IAutoMovieResolvedBone | undefined = bones[link.index];
        if (bone === undefined) continue;

        const local: IAutoMovieVector3 | undefined =
          localBodyAngularRates[link.index];
        if (local === undefined || bone.bone !== link.bone) return undefined;

        // A fixed offset moves with the parent only. The child's own rotation
        // affects its attached mass points later, not its joint origin here.
        const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          bone.worldPosition,
          link.parent < 0 ? root.position : bones[link.parent]!.worldPosition,
        );
        const linear: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          parentRate.linear,
          AutoMovieEngineVector3.cross(parentRate.angular, offset),
        );

        // Right-trivialized local rates live in the moving child frame, so the
        // complete child world rotation carries them into the common frame.
        const angular: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          parentRate.angular,
          AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, local),
        );
        resolved[link.index] = { linear, angular };
      }

      // A supplied descendant below a missing ancestor or a detached subtree was
      // never visited and cannot receive an inferred parent rate.
      return countDefined(resolved) === countDefined(bones)
        ? resolved
        : undefined;
    };
  }

  /**
   * Prepare the current square differential kinematics `J(q) qdot = goalRate`.
   * Match each task row to the goal derivative's frame and unit. The output
   * rate of each coordinate is in that coordinate's unit per second. Its
   * positive physical scale divides the coefficients and goal together. Keep
   * the supplied matrix and vectors immutable until return.
   *
   * Supply an analytic Jacobian on a single smooth branch. Include uncontrolled
   * ancestor and root motion in the Jacobian or subtract it from the desired
   * rate in the same task frame. Active constraints, changing constraint sets,
   * rectangular systems and unsupported charts require a derivative fallback.
   *
   * A solved result includes the residual in task units, scaled backward
   * errors, an infinity condition estimate and the computed inverse defect.
   * Their magnitudes describe the represented system and its numerical solve.
   *
   * @param rowScale Positive physical scale for every task row.
   * @returns The reader of the nonempty square task-row and coordinate-column
   *   matrix and the task derivative in the corresponding row units per second:
   *   fresh rates and diagnostics, or an unsupported, singular pivot or
   *   unrepresentable arithmetic result.
   */
  export function prepareSolveResolvedRate(
    rowScale: readonly number[],
  ): (
    jacobian: readonly (readonly number[])[],
    goalRate: readonly number[],
  ) => AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateResult {
    const supported: boolean = rowScale.every(
      (scale: number): boolean => !(scale <= 0),
    );
    return (
      jacobian: readonly (readonly number[])[],
      goalRate: readonly number[],
    ): AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsSolveResolvedRateResult => {
      const size: number = jacobian.length;
      if (
      size === 0 ||
      goalRate.length !== size ||
      rowScale.length !== size ||
      !supported
    )
      return { success: false, type: "unsupported" };
      for (let row: number = 0; row < size; ++row)
      if (jacobian[row]!.length !== size)
        return { success: false, type: "unsupported" };

      const scaled: number[][] = jacobian.map(
        (row: readonly number[], index: number): number[] =>
          row.map((value: number): number => value / rowScale[index]!),
      );
      const right: number[] = goalRate.map(
        (value: number, row: number): number => value / rowScale[row]!,
      );
      for (let row: number = 0; row < size; ++row) {
      // Detects arithmetic overflow or underflow of the row scaling, not an
      // invalid input.
        if (
        resolvedRateOverflow(right[row]!) ||
        (goalRate[row] !== 0 && right[row] === 0)
      )
        return { success: false, type: "unrepresentable" };
        for (let column: number = 0; column < size; ++column)
        if (
          resolvedRateOverflow(scaled[row]![column]!) ||
          (jacobian[row]![column] !== 0 && scaled[row]![column] === 0)
        )
          return { success: false, type: "unrepresentable" };
      }
      const solve: ((right: readonly number[]) => number[]) | null =
      AutoMovieEngineMath.prepareLinearSystem(scaled);
      if (solve === null) return { success: false, type: "singular" };
      const velocity: number[] = solve(right);
    // Detects arithmetic overflow of the solved rate, not an invalid input.
      if (velocity.some(resolvedRateOverflow))
      return { success: false, type: "unrepresentable" };
      const inverse: number[][] = [];
      const identity: number[] = new Array<number>(size).fill(0);
      const inverseRows: number[] = new Array<number>(size).fill(0);
      for (let column: number = 0; column < size; ++column) {
        identity[column] = 1;
        const values: number[] = solve(identity);
        identity[column] = 0;
      // Detects arithmetic overflow of the inverse column, not an invalid input.
        if (values.some(resolvedRateOverflow))
        return { success: false, type: "unrepresentable" };
        inverse.push(values);
        for (let row: number = 0; row < size; ++row)
        inverseRows[row]! += Math.abs(values[row]!);
      }
      const scratch: Float64Array = new Float64Array(4);
      let matrixNorm: number = 0;
      for (const row of scaled)
      matrixNorm = Math.max(
        matrixNorm,
        row.reduce(
          (sum: number, value: number): number => sum + Math.abs(value),
          0,
        ),
      );
      const inverseNorm: number = Math.max(...inverseRows);
      const conditionEstimate: number = matrixNorm * inverseNorm;
    // Detects arithmetic overflow of the norm product, not an invalid input.
      if (resolvedRateOverflow(conditionEstimate))
      return { success: false, type: "unrepresentable" };
      let inverseDefect: number = 0;
      for (let row: number = 0; row < size; ++row) {
        let sum: number = 0;
        for (let column: number = 0; column < size; ++column) {
          rowDot(
            scratch,
            scaled[row]!,
            inverse[column]!,
            row === column ? -1 : 0,
            false,
          );
          sum += Math.abs(scratch[0]! + scratch[1]!);
        }
        inverseDefect = Math.max(inverseDefect, sum);
      }
    // Detects arithmetic overflow of the defect sum, not an invalid input.
      if (resolvedRateOverflow(inverseDefect))
      return { success: false, type: "unrepresentable" };

      const residual: number[] = [];
      const scaledResidual: number[] = [];
      let componentwiseBackwardError: number = 0;
      let residualNorm: number = 0;
      const velocityNorm: number = Math.max(
        ...velocity.map((value: number): number => Math.abs(value)),
      );
      const rightNorm: number = Math.max(
        ...right.map((value: number): number => Math.abs(value)),
      );
      for (let row: number = 0; row < size; ++row) {
        rowDot(scratch, jacobian[row]!, velocity, -goalRate[row]!);
        const error: number = scratch[0]! + scratch[1]!;
        const magnitude: number = scratch[2]! + scratch[3]!;
      // Detects arithmetic overflow of the residual sums, not an invalid input.
        if (resolvedRateOverflow(error) || resolvedRateOverflow(magnitude))
        return { success: false, type: "unrepresentable" };

        residual.push(error);
        componentwiseBackwardError = Math.max(
        componentwiseBackwardError,
        magnitude === 0
          ? error === 0
            ? 0
            : Infinity
          : Math.abs(error) / magnitude,
      );
        rowDot(scratch, scaled[row]!, velocity, -right[row]!, false);
        const scaledError: number = scratch[0]! + scratch[1]!;
      // Detects arithmetic overflow of the scaled residual, not an invalid input.
        if (resolvedRateOverflow(scaledError))
        return { success: false, type: "unrepresentable" };
        scaledResidual.push(scaledError);
        residualNorm = Math.max(residualNorm, Math.abs(scaledError));
      }
      const denominator: number = matrixNorm * velocityNorm + rightNorm;
    // Detects arithmetic overflow of the backward-error scale, not an invalid
    // input.
      if (resolvedRateOverflow(denominator))
      return { success: false, type: "unrepresentable" };
      const normwiseBackwardError: number =
      denominator === 0
        ? residualNorm === 0
          ? 0
          : Infinity
        : residualNorm / denominator;
    // A nonzero error against a zero magnitude has no relative size.
      if (
      componentwiseBackwardError === Infinity ||
      normwiseBackwardError === Infinity
    )
      return { success: false, type: "unrepresentable" };
      return {
        success: true,
        velocity,
        residual,
        scaledResidual,
        conditionEstimate,
        inverseDefect,
        componentwiseBackwardError,
        normwiseBackwardError,
      };
    };
  }

  /**
   * Prepare the total range-of-motion overshoot of one joint's clinical angles,
   * in degrees, or `0` when the joint is within its constraint.
   *
   * It sums the overshoot of every fault {@link prepareScanJointRom}'s reader
   * reports, the measure the pose gate's `prepareValidateJointRom` words into its
   * violations, so a solver that ranks candidates by this number cannot judge
   * itself by a kinder rule than the gate, and a ranking over hundreds of
   * candidates builds no message for any of them. A `null` constraint scores
   * `0`.
   *
   * Prepare the gate's exact overshoot sum for joints of one fixed bone. The
   * bone, constraint and optional frame stay unchanged for the scorer's
   * synchronous operation. A null constraint still scores zero without
   * admitting any coordinate. The scanner owns lazy prepared basis/factor
   * sharing for gated joints; every candidate retains its original checks,
   * numerical reading and fault order.
   *
   * Constant setup owns one closure and the scanner's fixed-size optional
   * frame/composer until caller release. No target or joint result survives a
   * score, and a changed rig or ROM requires a new scorer.
   *
   * Every supplied joint must name the prepared bone. The scanner keeps its
   * canonical humanoid frame fallback when no rig is supplied and owns all
   * interval, cone and swing-twist rules. Preparation adds no tolerance,
   * alternative frame or candidate-answer cache; each actual score is scanned.
   * The optional rotation is the one the angles were read from on the range's
   * own frame (`AutoMovieEngineKinematics.prepareJointRomScan`).
   */
  export function prepareJointRomOvershoot(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint | null,
    rig?: IAutoMoviePreparedJointRotationFrame,
  ): (joint: IAutoMovieJointPose, rotation?: IAutoMovieQuaternion) => number {
    if (constraint === null)
      return (
        _joint: IAutoMovieJointPose,
        _rotation?: IAutoMovieQuaternion,
      ): number => 0;
    return AutoMovieEngineKinematics.prepareJointRomScan(bone, constraint, rig);
  }

  /**
   * Prepare a joint's admitted abduction interval at a flexion: its `abduction`
   * interval, the ceiling raised linearly with flexion by its `abductionFlexed`
   * coupling up to that coupling's flexion and held beyond
   * (`IAutoMovieFlexedAbduction`); extension keeps the neutral ceiling.
   *
   * @param constraint The joint's range.
   * @returns The reader of its flexion, degrees, or null at rest: the interval,
   *   the constraint's own when it has no coupling or the flexion adds nothing;
   *   null for an immobile axis.
   */
  export function prepareAbductionRange(
    constraint: IAutoMovieJointConstraint,
  ): (flexion: number | null) => IAutoMovieAngleRange | null {
    const allowed: IAutoMovieAngleRange | null = constraint.abduction;
    const flexed: IAutoMovieFlexedAbduction | null | undefined =
      constraint.abductionFlexed;
    if (allowed === null || flexed === undefined || flexed === null)
      return (): IAutoMovieAngleRange | null => allowed;
    return (flexion: number | null): IAutoMovieAngleRange | null => {
      const raised: number = Math.min(
        1,
        Math.max(0, (flexion ?? 0) / flexed.flexion),
      );
      return raised === 0
        ? allowed
        : {
            min: allowed.min,
            max: allowed.max + (flexed.max - allowed.max) * raised,
          };
    };
  }

  /**
   * Prepare to project one joint into admitted axis intervals, preserving null rest and
   * forcing specified immobile axes to zero. A swing cap blends toward the box
   * point nearest neutral; unrestricted multi-turn overrides are outside the
   * bisection's monotonic-segment guarantee.
   *
   * A ball joint whose constraint declares `swingTwist`, on a bone with axes in
   * its frame (the caller's `rig`, or the humanoid tables' through
   * `AutoMovieEngineSwingTwistRange.of`), is instead brought into its range as
   * a rotation (`AutoMovieEngineSwingTwistRange.prepareProject`: its direction along
   * its great circle from rest, its twist clamped) and read back in the reading
   * the three-angle box prefers; a joint already inside comes back as given.
   *
   * @param bone The bone every joint read belongs to.
   * @param constraint Its resolved range.
   * @param rig The bone's frame as the caller's rig resolves it; the humanoid
   *   tables' when absent.
   * @returns The reader of the joint's clinical angles: the joint in range, a
   *   value, the input record itself where every projected angle is its own,
   *   else a fresh record; neither is to be edited.
   */
  export function prepareClampJointRom(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint,
    rig?: IAutoMoviePreparedJointRotationFrame,
  ): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
    const clamp: ReturnType<typeof prepareClampJointRomValues> =
      prepareClampJointRomValues(bone, constraint, rig);
    return (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
      clamp(joint.flexion, joint.abduction, joint.twist, joint);
  }

  /**
   * Prepare actual joint clamps for one unchanged rig operation. Each bone's
   * constraint and frame are read once, and every incoming joint is projected. A
   * bone whose frame refuses refuses its own joints alone.
   *
   * An optional axes table must be the complete result of
   * skeletonJointAxes(skeleton, AutoMovieEngineHumanoidJointAxes) for this same
   * operation.
   *
   * Metadata setup costs O(B+D), followed by the existing projection per input
   * joint, for B bones and D requested names. The returned function owns at
   * most B first-bone records, D clamp closures with optional lazy swing-twist
   * bases and one axes table; release it when the operation ends, including
   * failure. A later solve creates a new preparation, so no mutable skeleton
   * identity is cached.
   *
   * @param skeleton The rig, unchanged until the returned clamp is released.
   * @param resolvedAxes Its already resolved canonical axes table, when
   *   available.
   * @returns A clamp that preserves each unconstrained input joint by identity,
   *   carrying its angle-taking form (IPrepared.values).
   */
  export function prepareClampJointToSkeleton(
    skeleton: IAutoMovieSkeleton,
    resolvedAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  ): IAutoMovieClampPose.IJoints {
    const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
      resolvedAxes ??
      AutoMovieEngineKinematics.skeletonJointAxes(
        skeleton,
        AutoMovieEngineHumanoidJointAxes,
      );
    // Each bone's override, its first record's.
    const overrides: (IAutoMovieJointConstraint | null | undefined)[] = [];
    for (const bone of skeleton.bones) {
      const index: number = AutoMovieEngineBoneIndex[bone.bone];
      if (overrides[index] === undefined)
        overrides[index] = bone.constraint ?? null;
    }
    const pairs: readonly IPair[] = AutoMovieEngineBoneNames.map(
      (name: AutoMovieHumanoidBone, index: number): IPair => {
        const constraint: IAutoMovieJointConstraint | null =
          AutoMovieEngineKinematics.getConstraint(
            name,
            overrides[index] ?? null,
          );
        return refusedOnUse<IPair>(
          constraint === null ||
            constraint.swingTwist === undefined ||
            constraint.swingTwist === null
            ? undefined
            : axes[name],
          "swingTwistRange axes",
          (): IPair =>
            prepareConstraintPair(
              name,
              constraint,
              (): IAutoMovieJointRotationFrame | undefined =>
                constraint === null ||
                constraint.swingTwist === undefined ||
                constraint.swingTwist === null
                  ? undefined
                  : AutoMovieEngineSwingTwistRange.fromAxes(name, axes[name]),
            ),
          (refuse: () => never): IPair => ({ joint: refuse, values: refuse }),
        );
      },
    );
    // The clamp carries its angle-taking form as its own member (`values`):
    // the same clamps read from a joint's bone and three clinical angles,
    // for a writer that has the angles, each returning the record the
    // record clamp returns for the record of those values (an unconstrained
    // bone's a fresh record of them, where the record clamp hands its input
    // back), on the same per-bone constraints and frames.
    const clamp: IAutoMovieClampPose.IJoints = Object.assign(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
        pairs[AutoMovieEngineBoneIndex[joint.bone]]!.joint(joint),
      {
        values: (
          bone: AutoMovieHumanoidBone,
          flexion: number | null,
          abduction: number | null,
          twist: number | null,
        ): IAutoMovieJointPose =>
          pairs[AutoMovieEngineBoneIndex[bone]]!.values(
            bone,
            flexion,
            abduction,
            twist,
          ),
      },
    );
    return declareOwnedClamp(clamp, undefined);
  }

  /**
   * One bone's clamp under a skeleton, its override or the humanoid table and
   * its swing-twist frame resolved once, for a caller that clamps the same bone
   * many times within one solve (a sweep's candidates): each call clamps
   * with the skeleton as it stood when the clamp was made, its override,
   * otherwise the humanoid default table, and an unconstrained joint returns by
   * identity. Nothing is kept beyond the
   * closure, since a skeleton's contents may change between solves.
   *
   * @param bone The bone.
   * @param skeleton The skeleton.
   * @returns The clamp of a joint of that bone.
   *
   *   States the one-bone closure, fixed-input operation scope, skeleton mutation
   *   boundary and caller-owned lifetime. Uses the first matching bone for
   *   override precedence and the shared private constraint gate, resolving a
   *   current skeleton frame only for an actual swing-twist clamp. One
   *   first-bone lookup and one shared clamp preparation; numerical projection
   *   stays in prepareClampJointRom. Missing bones preserve default ROM, and an
   *   unconstrained bone never resolves a swing-twist frame. O(B) lookup and,
   *   only for a swing-twist constraint, an O(B) axis merge are paid once per
   *   closure; box/cone clamps skip unused axes metadata and later invocations
   *   perform the existing projection only. The closure borrows this
   *   operation's resolved constraint and frame; a new preparation reads
   *   current skeleton contents, including axes replaced on the same bones
   *   list. The caller owns one closure borrowing one constraint and frame
   *   until its solve ends; no global skeleton cache, task or handle is
   *   retained.
   */
  export function prepareClampJointToSkeletonOf(
    bone: IAutoMovieJointPose["bone"],
    skeleton: IAutoMovieSkeleton,
  ): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
    const found: IAutoMovieBone | undefined = skeleton.bones.find(
      (b: IAutoMovieBone): boolean => b.bone === bone,
    );
    const constraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(bone, found?.constraint ?? null);
    return prepareConstraintClamp(
      bone,
      constraint,
      (): IAutoMovieJointRotationFrame | undefined =>
        constraint === null ||
        constraint.swingTwist === undefined ||
        constraint.swingTwist === null
          ? undefined
          : AutoMovieEngineSwingTwistRange.of(bone, skeleton),
    );
  }

  /**
   * Prepare the same one-bone clamp from a caller's first matching bone and
   * frame reader, allowing one pose operation to share its index and axes. The
   * supplied record must belong to bone; undefined preserves named default ROM.
   * The frame reader runs only after the joint is constrained.
   *
   * @param bone The joint's bone name.
   * @param found The first matching skeleton bone, or undefined when absent.
   * @param readRig The frame resolved from that same unchanged skeleton.
   * @returns A clamp for joints of bone, borrowing the resolved constraint and
   *   frame.
   *
   *   States lookup provenance, absent-bone default behavior, frame-reader
   *   ordering and the closure's fixed bone and lifetime. getConstraint owns
   *   override/default precedence; an unconstrained joint returns by identity,
   *   otherwise the frame is read once and prepareClampJointRom performs each actual
   *   projection. This shared preparation separates bone lookup from the
   *   unchanged constraint gate and projection used by standalone and full-pose
   *   clamps. Does not validate skeleton membership, repair axes or cache a
   *   clamped answer; the caller supplies the actual first matching bone and
   *   same-skeleton rig reader. Constant preparation apart from the caller's
   *   frame reader, then the existing projection for every joint; no bone scan
   *   is performed here. Reuses this operation's constraint/frame and a
   *   swing-twist frame's lazy basis while preserving every actual projection;
   *   no state is shared across solves. One returned clamp owns its optional
   *   prepared frame, private readers and at most one admitted-axis reference
   *   and one swing basis plus borrowed constraint/axis/frame records, released
   *   with the operation; ordinary box clamps keep no prepared swing basis and
   *   a one-shot swing clamp pays the fixed-size wrapper and its three
   *   closures.
   */
  export function prepareClampJointToSkeletonResolved(
    bone: IAutoMovieJointPose["bone"],
    found: IAutoMovieBone | undefined,
    readRig: () => IAutoMovieJointRotationFrame | undefined,
  ): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
    const constraint: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(bone, found?.constraint ?? null);
    return prepareConstraintClamp(bone, constraint, readRig);
  }

  /**
   * Borrow this owner's exact factory callable for synchronous scratch inputs.
   * The returned function is the original callable, with no replacement or
   * extra invocation. Its closure stores only fixed source metadata and never
   * an input or result joint. Unconstrained projection can return the input
   * itself; copy a selected/retained result before editing that scratch again.
   *
   * The declaration from of/resolved/prepare names its exact producer.
   * Unknown, wrapped, proxied or bound callbacks return undefined, so their
   * original fresh-input/callback behavior remains the consumer's fallback.
   * This lookup certifies no ROM, matching domain, projection outcome or input
   * validity. It costs constant work, stores no joint and retains no callable
   * strongly; release the borrowed function with its owning operation.
   */
  export function borrowClampJoint(
    clamp: IClamp,
  ): ((joint: IAutoMovieJointPose) => IAutoMovieJointPose) | undefined {
    return clamp.owned?.producer === clamp ? clamp : undefined;
  }

  /**
   * Test whether a genuine one-joint clamp owns the exact borrowed constraint.
   * All-bone clamps and opaque callbacks have no one-joint constraint
   * identity.
   *
   * The declaration binds the constraint to the one-joint clamp that uses it.
   * Identity proves the fixed domain without constructing a joint, invoking the
   * clamp or retaining an input or projection result.
   */
  export function clampJointToSkeletonOwnsConstraint(
    clamp: IClamp,
    constraint: IAutoMovieJointConstraint,
  ): boolean {
    const owned: IOwnedJointClamp | undefined = clamp.owned;
    return owned?.producer === clamp && owned.constraint === constraint;
  }

  /**
   * Prepare full-pose clamps: each returns a new pose/joint array by applying
   * effective skeleton ROM to each joint. Root and unconstrained joint records
   * remain borrowed; pose/skeleton identity admission and unrestricted
   * multi-turn cone correctness are separate responsibilities. The
   * skeleton and its records must stay unchanged until this function is
   * released; every pose's numerical projection still runs, including when a
   * caller intentionally clamps an earlier clamp's result again.
   *
   * The shared joint owner lazily indexes B bones and prepares D requested
   * names once. Each call still costs O(J) projections and creates a fresh
   * wrapper and joint array, borrowing its root and unconstrained records. The
   * caller releases the closure on completion or failure; no pose or projected
   * result is retained between calls.
   *
   * @param skeleton The unchanged rig used by every pose of this operation.
   * @returns A full-pose clamp borrowing only operation-scoped rig metadata,
   *   carrying its one-joint clamp (`IPrepared.joints`) and that clamp's
   *   angle-taking form (`IPrepared.values`) as its own members.
   */
  export function prepareClampPose(
    skeleton: IAutoMovieSkeleton,
  ): IAutoMovieClampPose.IPrepared {
    const clamp: IAutoMovieClampPose.IJoints =
      AutoMovieEngineKinematics.prepareClampJointToSkeleton(skeleton);
    function project(pose: IAutoMoviePose): IAutoMoviePose {
      return {
        skeleton: pose.skeleton,
        root: pose.root,
        joints: pose.joints.map(clamp),
      };
    }

    // The projection carries the joint clamp it maps and that clamp's
    // angle-taking form as its own members: a borrower that holds the
    // projection reads them, nothing is looked up.
    return Object.assign(project, { joints: clamp, values: clamp.values });
  }

  /**
   * Prepare one joint's measure against its range of motion, each fault reported
   * to the caller with no message: the single owner of what counts as a ROM fault
   * and how far past the limit it lies, read by the pose gate
   * ({@link prepareValidateJointRom}), which words each fault, and by the solvers'
   * candidate ranking (`prepareJointRomOvershoot`), which only sums them.
   *
   * Faults are reported in axis order (flexion, abduction, twist), then the
   * combined swing. A `null` angle is rest and reports nothing on its own axis;
   * `0` reports nothing on an immobile (`null`) axis, whose rest it is, but is
   * measured against a range that excludes it. An angle on an immobile axis
   * overshoots by its whole magnitude, and one outside its interval by its
   * distance to the nearer bound. The swing is the coupling of flexion and
   * abduction, a `null` axis contributing its actual rotation, `0`, and
   * overshoots by what it exceeds `swingDeg`.
   *
   * A ball joint whose constraint declares `swingTwist` is measured by its
   * rotation instead (`AutoMovieEngineSwingTwistRange`), in the frame of its
   * bone the caller's rig resolves (`rig`), or the humanoid tables'
   * (`AutoMovieEngineSwingTwistRange.of`): a `swing` fault by the degrees its
   * direction lies past the reach of its flexion and abduction ranges, then a
   * `twist` fault by the degrees its turn about its own axis lies past
   * `swingTwist.twist`. A bone with no axes in that frame keeps the three-angle
   * scan.
   *
   * @param bone The joint's bone.
   * @param constraint Ordered axis intervals and an optional swing cone.
   * @param rig The bone's frame as the caller's rig resolves it
   *   (`AutoMovieEngineSwingTwistRange.of(bone, skeleton)`); the humanoid
   *   tables' when absent.
   * @returns The reader of joint angles in the constraint's degree frame, `null`
   *   at rest, and of a report called once per fault with the faulted part, the
   *   measured value in degrees and its overshoot in degrees.
   */
  export function prepareScanJointRom(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint,
    rig?: IAutoMoviePreparedJointRotationFrame,
  ): IRomScan {
    const range: IAutoMoviePreparedJointRotationFrame | undefined = gatedRange(
      bone,
      constraint,
      rig,
    );

    // A ball joint gated by swing and twist reads its rotation, not its three
    // angles: the swing past the reach of its flexion and abduction ranges,
    // then the twist past its interval, in the frame its clinical angles are
    // written in: the caller's rig's, or the humanoid tables'.
    if (
      range !== undefined &&
      constraint.swingTwist !== undefined &&
      constraint.swingTwist !== null
    ) {
      const gate: IRomGate = prepareGate(constraint.swingTwist, range);
      const compose: IJointComposer =
        AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
          AutoMovieEngineKinematics.normalizeJointAxes(
            range.axes,
            "jointToQuaternion axes",
          ),
          range.frame,
        );

      // The rotation the angles were read from, when the caller has it on
      // the range's own frame, is what composing them gives back.
      return (
        joint: IAutoMovieJointPose,
        report: IRomReport,
        rotation?: IAutoMovieQuaternion,
      ): void => gate(rotation ?? compose(joint), report);
    }
    const abductionRange: (
      flexion: number | null,
    ) => IAutoMovieAngleRange | null =
      AutoMovieEngineKinematics.prepareAbductionRange(constraint);
    return (
      joint: IAutoMovieJointPose,
      report: IRomReport,
    ): void => {
      for (const axis of SCANNED_AXES) {
        const angle: number | null = joint[axis];
        // A hip's abduction ceiling rises with its flexion (`prepareAbductionRange`).
        const allowed: IAutoMovieAngleRange | null =
          axis === "abduction"
            ? abductionRange(joint.flexion)
            : constraint[axis];
        if (angle === null) continue;
        // 0 is only implicitly fine on an IMMOBILE axis (it is that axis's rest);
        // against a zero-excluding override like [10, 90] it must report, or
        // validate would call clean what the clamp moves to the min (#1057)
        if (angle === 0 && allowed === null) continue;
        // immobile axis: the gap is the whole distance from the required 0
        if (allowed === null) report(axis, angle, Math.abs(angle));
        else if (angle < allowed.min) report(axis, angle, allowed.min - angle);
        else if (angle > allowed.max) report(axis, angle, angle - allowed.max);
      }

      // Combined swing cone (ball joints): caps the corner the per-axis boxes miss.
      // The cone is a COUPLING between the two axes, not a per-axis check, so a
      // resting (`null`) axis is not exempt. It contributes its actual rotation, 0,
      // exactly as the renderer reads it (`prepareJointToQuaternion`'s `?? 0`).
      // Gating on both axes being non-null made `{flexion:150, abduction:null}` pass
      // while its identical twin `{flexion:150, abduction:0}` (the same quaternion)
      // failed (#1245).
      if (constraint.swingDeg !== undefined && constraint.swingDeg !== null) {
        const swing: number = AutoMovieEngineKinematics.swingConeAngle(
          joint.flexion ?? 0,
          joint.abduction ?? 0,
        );
        if (swing > constraint.swingDeg)
          report("swing", swing, swing - constraint.swingDeg);
      }
    };
  }

  /**
   * One joint's scan: every fault reported in order, the rotation its angles were
   * read from given where the caller has it on the range's own frame.
   */
  export type IRomScan = (
    joint: IAutoMovieJointPose,
    report: IRomReport,
    rotation?: IAutoMovieQuaternion,
  ) => void;

  /** One fault's part, measured value and overshoot, both in degrees. */
  export type IRomReport = (
    part: IAutoMovieScanJointRom.Part,
    actual: number,
    overshoot: number,
  ) => void;

  /**
   * Prepare numerical scans for one bone's unchanged constraint and clinical
   * frame. Every input joint must name that bone. The canonical humanoid frame
   * remains the fallback when no rig is supplied, as in a direct scan. Creating
   * the scorer admits no axis or angle; the first gated candidate admits its
   * basis at the original composition site. Later candidates share only that
   * basis and their pure axis factors, while all checks, swing/twist readings
   * and ordered additions still run.
   *
   * Preparation is constant work. One closure owns one optional prepared frame
   * and lazy joint composer for this synchronous operation, released with the
   * scorer. No joint, quaternion result or target history is cached.
   *
   * The same private fault scan evaluates every candidate, with its checks
   * before any composition. Only the gated frame and composition factors are
   * prepared, without duplicating interval, cone or swing-twist fault rules.
   * Canonical fallback, ordered additions and tolerances remain unchanged.
   * Exact unchanged bone/constraint/axes/frame inputs justify that preparation;
   * each candidate still owns its fresh outer product and actual reading.
   *
   * A caller that read the joint's angles off a rotation, on a basis and rest
   * frame that are the range's own (`readsSwingTwistFrame`), passes that
   * rotation: a gated joint's range then reads it instead of the rotation its
   * angles compose back to, the same rotation up to the rounding of the round
   * trip, and composes nothing.
   */
  export function prepareJointRomScan(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint,
    rig?: IAutoMoviePreparedJointRotationFrame,
  ): (joint: IAutoMovieJointPose, rotation?: IAutoMovieQuaternion) => number {
    const scan: IRomScan = AutoMovieEngineKinematics.prepareScanJointRom(
      bone,
      constraint,
      rig,
    );
    return (
      joint: IAutoMovieJointPose,
      rotation?: IAutoMovieQuaternion,
    ): number => {
      let total: number = 0;
      scan(
        joint,
        (
          _part: IAutoMovieScanJointRom.Part,
          _actual: number,
          overshoot: number,
        ): void => {
          total += overshoot;
        },
        rotation,
      );
      return total;
    };
  }

  /**
   * The same overshoot sum for one bone gated by swing and twist, read from the
   * joint's rotation alone: what `prepare`'s scorer returns for a joint whose
   * angles were read off that rotation on the range's own basis and rest frame
   * (`readsSwingTwistFrame`), the gate's swing then twist faults in their
   * order, with no angles to read. Null for an unconstrained or ungated bone,
   * whose scan reads the angles themselves.
   *
   * @param bone The bone.
   * @param constraint Its effective ROM.
   * @param rig Its frame as the caller's rig resolves it; the humanoid tables'
   *   when absent.
   * @returns The scorer of a rotation, degrees, or null.
   */
  export function prepareRotatedJointRomScan(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint | null,
    rig?: IAutoMoviePreparedJointRotationFrame,
  ): ((rotation: IAutoMovieQuaternion) => number) | null {
    if (constraint === null) return null;
    const swingTwist: IAutoMovieJointConstraint["swingTwist"] =
      constraint.swingTwist;
    if (swingTwist === undefined || swingTwist === null) return null;
    const range: IAutoMoviePreparedJointRotationFrame | undefined = gatedRange(
      bone,
      constraint,
      rig,
    );
    if (range === undefined) return null;
    const gate: IRomGate = prepareGate(swingTwist, range);
    return (rotation: IAutoMovieQuaternion): number => {
      let total: number = 0;
      gate(
        rotation,
        (
          _part: IAutoMovieScanJointRom.Part,
          _actual: number,
          overshoot: number,
        ): void => {
          total += overshoot;
        },
      );
      return total;
    };
  }

  /**
   * Prepare the conversion of rig degrees to clinical = sign * rig + neutral.
   * Null rest remains null and an absent frame preserves the angle.
   */
  export function prepareToClinicalAngle(
    frame: IAutoMovieAxisFrame | undefined,
  ): (rig: number | null) => number | null {
    return prepareClinicalAngleReader(frame);
  }

  /**
   * Prepare the conversion of clinical degrees to rig = (clinical - neutral) /
   * sign. Null rest remains null and an absent frame preserves the angle.
   */
  export function prepareToRigAngle(
    frame: IAutoMovieAxisFrame | undefined,
  ): (clinical: number | null) => number | null {
    return prepareRigAngleReader(frame);
  }

  /**
   * Borrow a nonnull supplied override, otherwise the default humanoid
   * constraint, otherwise null. Null override means fallback rather than
   * explicit disablement; this lookup validates no numerical bounds.
   */
  export function getConstraint(
    bone: AutoMovieHumanoidBone,
    override: IAutoMovieJointConstraint | null,
  ): IAutoMovieJointConstraint | null {
    return readJointRomConstraint(bone, override);
  }

  /**
   * Convert clinical degree interval endpoints by (clinical - neutral) / sign
   * and reorder mirrored bounds. Null axes remain immobile and absent frames
   * retain range identity. swingDeg is carried as the existing rest-deviation
   * policy; arbitrary neutral shifts do not prove clinical swing-metric
   * invariance.
   */
  export function restRelativeConstraint(
    clinical: IAutoMovieJointConstraint,
    frame: IAutoMovieRestFrame,
  ): IAutoMovieJointConstraint {
    return convertRestRelativeConstraint(clinical, frame);
  }

  /**
   * Compute combined orthogonal-axis swing as 2 * acos(cos(flexion/2) *
   * cos(abduction/2)), with degree inputs/output. Finite representable
   * arithmetic returns the closed range [0, 360]; multi-turn inputs are
   * periodic and are not universally monotonic from zero.
   */
  export function swingConeAngle(flexion: number, abduction: number): number {
    return (
      (Math.acos(
        Math.cos((flexion * Math.PI) / 360) *
          Math.cos((abduction * Math.PI) / 360),
      ) *
        360) /
      Math.PI
    );
  }

  /**
   * Prepare, from a feasible anchor toward an outside endpoint, the greatest parameter
   * read whose swing stays inside the cone, to the width forty bisections leave
   * (`HALVINGS`). The swing along the segment is continuous, so the bracket is
   * closed by false position and whatever width that leaves by bisection
   * (`bracketedCrossing`); the retained lower end is a parameter actually read
   * inside the cone. The largest-boundary interpretation requires monotonic
   * swing on that segment, a premise current admission does not prove for
   * unrestricted multi-turn overrides. An already admitted endpoint returns
   * one.
   */
  export function prepareSwingConeBlend(
    anchorFlexion: number,
    anchorAbduction: number,
    swingDeg: number,
  ): (flexion: number, abduction: number) => number {
    const anchored: number =
      AutoMovieEngineKinematics.swingConeAngle(anchorFlexion, anchorAbduction) -
      swingDeg;
    return (flexion: number, abduction: number): number => {
      const end: number = AutoMovieEngineKinematics.swingConeAngle(
        flexion,
        abduction,
      );
      if (end <= swingDeg) return 1;
      function at(t: number): number {
        return AutoMovieEngineKinematics.swingConeAngle(
          anchorFlexion + (flexion - anchorFlexion) * t,
          anchorAbduction + (abduction - anchorAbduction) * t,
        );
      }
      const travel: number = Math.hypot(
        flexion - anchorFlexion,
        abduction - anchorAbduction,
      );

    // Under a feasible anchor and monotonic segment, the retained lower end is
    // an admitted cone value.
      return AutoMovieEngineMath.bracketedCrossing({
        f: (t: number): number => at(t) - swingDeg,
        past: (excess: number): boolean => excess > 0,
        low: 0,
        high: 1,
        known: { low: anchored, high: end - swingDeg },
        tolerance: Math.max(
          2 ** -CONE_HALVINGS,
          travel > 0 ? AutoMovieEngineRomTolerance / travel : 1,
        ),
      }).low;
    };
  }

  /**
   * Prepare to append one bone's axis range/ROM violations and a combined swing
   * violation to the caller's collector. Null angles mean rest and contribute
   * zero to swing; immobile axes admit null/zero. Field paths and degree
   * overshoots preserve correction provenance, while constraint admission is
   * separate.
   *
   * @param bone The joint's bone.
   * @param constraint Its range.
   * @param rig Its frame as the caller's rig resolves it, when supplied.
   * @returns The reader of the joint, its field path and the collector.
   */
  export function prepareValidateJointRom(
    bone: AutoMovieHumanoidBone,
    constraint: IAutoMovieJointConstraint,
    rig?: IAutoMovieValidateJointRom.IProps["rig"],
  ): (
    joint: IAutoMovieJointPose,
    path: string,
    collector: IAutoMovieViolationAppendSink,
  ) => void {
    const abductionRange: (
      flexion: number | null,
    ) => IAutoMovieAngleRange | null =
      AutoMovieEngineKinematics.prepareAbductionRange(constraint);
    // The faults and their distances come from `prepareScanJointRom`, the measure the solvers rank candidates by; only their wording is decided here.
    const scanned: (joint: IAutoMovieJointPose, report: IRomReport) => void =
      AutoMovieEngineKinematics.prepareScanJointRom(
        bone,
        constraint,
        rig === undefined ||
          constraint.swingTwist === undefined ||
          constraint.swingTwist === null
          ? undefined
          : AutoMovieEngineSwingTwistRange.prepare(bone, rig, constraint),
      );
    return (
      joint: IAutoMovieJointPose,
      path: string,
      collector: IAutoMovieViolationAppendSink,
    ): void =>
    scanned(
      joint,
      (
        part: IAutoMovieScanJointRom.Part,
        actual: number,
        overshoot: number,
      ): void => {
        const swingTwist: IAutoMovieSwingTwistLimit | null =
          constraint.swingTwist ?? null;
        if (swingTwist !== null) {
          collector.push(
            "rom",
            `${path}.${part}`,
            part === "swing"
              ? `${joint.bone} must point where its flexion and abduction ranges reach, but points ${actual.toFixed(1)}° from rest, ${overshoot.toFixed(1)}° past that reach on its great circle`
              : `${joint.bone} turn about its own axis must be within [${swingTwist.twist.min}, ${swingTwist.twist.max}]° from its rest (swing and twist), but was ${actual.toFixed(1)} (${overshoot.toFixed(1)}° past limit)`,
            actual,
            overshoot,
          );
          return;
        }
        if (part === "swing") {
          collector.push(
            "rom",
            `${path}.swing`,
            `${joint.bone} combined flexion+abduction swing must be within ${constraint.swingDeg}° of neutral (the joint's reachable cone), but was ${actual.toFixed(1)}° (${overshoot.toFixed(1)}° past the cone)`,
            actual,
            overshoot,
          );
          return;
        }
        const allowed: IAutoMovieAngleRange | null =
          part === "abduction"
            ? abductionRange(joint.flexion)
            : constraint[part];
        if (allowed === null)
          collector.push(
            "rom",
            `${path}.${part}`,
            `${joint.bone} does not move in ${part}; this axis must be null or 0, but was ${actual} (${overshoot}° off)`,
            actual,
            overshoot,
          );
        else
          collector.push(
            "rom",
            `${path}.${part}`,
            `${joint.bone} ${part} must be within [${allowed.min}, ${allowed.max}]° (anatomical ROM), but was ${actual} (${overshoot}° past limit)`,
            actual,
            overshoot,
          );
      },
    );
  }

  /**
   * Read the fixed humanoid bone partition for lowerBody, upperBody and head.
   * Face owns expression channels and returns no bones; fullBody returns their
   * union. Fixed partition arrays are borrowed readonly values.
   */
  export function bodyRegionBones(
    region: AutoMovieBodyRegion,
  ): readonly AutoMovieHumanoidBone[] {
    if (region === "lowerBody") return LOWER_BODY;
    if (region === "upperBody") return UPPER_BODY;
    if (region === "head") return HEAD_BONES;
    if (region === "face") return [];
    return [...LOWER_BODY, ...UPPER_BODY, ...HEAD_BONES]; // fullBody
  }

  /**
   * Prepare an admitted motion root's frame through the context's staged rigid
   * world frame. Missing motion or a null sampled root gives null. Output
   * rotation and heading include the motion root; root scale is not represented.
   *
   * @param context The actor's context.
   * @param motion Its motion.
   * @returns The reader of a shot-local time, seconds.
   */
  export function prepareResolveActorWorldFrame(
    context: IAutoMovieActorContext,
    motion: IAutoMovieMotion | undefined,
  ): (t: number) => IAutoMovieActorWorldFrame | null {
    if (motion === undefined) return (): null => null;
    const staged: IAutoMovieActorWorldFrame = actorContextWorldFrame(context);
    const rootAt: (t: number) => IAutoMovieTransform | null =
      AutoMovieEngineMotionSampling.prepareSampleRoot(motion);
    return (t: number): IAutoMovieActorWorldFrame | null => {
      const root: IAutoMovieTransform | null = rootAt(t);
      if (root === null) return null;
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        staged.rotation,
        root.rotation,
      );
      const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        {
          x: 0,
          y: 0,
          z: 1,
        },
      );
      return {
        position: AutoMovieEngineVector3.add(
          staged.position,
          AutoMovieEngineQuaternion.rotateVector(
            staged.rotation,
            root.translation,
          ),
        ),
        rotation,
        facingDeg: (Math.atan2(forward.x, forward.z) * 180) / Math.PI,
      };
    };
  }

  /**
   * Prepare a bone action target's place, world metres, on its actor's rig and
   * sampled motion, or the rest pose when motion is absent. Non-bone targets, an
   * absent actor or rig or an absent resolved bone give null. Staged
   * heading/position are applied after pose-root FK exactly once.
   *
   * @param target The action's target.
   * @param context The context of the actor the target names, when there is one.
   * @param motion That actor's motion, when it has one.
   * @returns The reader of a shot-local time, seconds.
   */
  export function prepareResolveBoneTarget(
    target: IAutoMovieActionTarget,
    context: IAutoMovieActorContext | undefined,
    motion: IAutoMovieMotion | undefined,
  ): (t: number) => IAutoMovieVector3 | null {
    if (target.kind !== "bone" || context?.rig === undefined)
      return (): null => null;
    const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
      AutoMovieEngineKinematics.prepareResolvePose(
        context.rig,
        AutoMovieEngineHumanoidJointAxes,
        context.restFrames,
        undefined,
        [target.bone],
      );
    const facing: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        context.facingDeg,
      );
    const poseAt: ((t: number) => IAutoMoviePose) | undefined =
      motion === undefined
        ? undefined
        : AutoMovieEngineMotionSampling.prepareSamplePose(motion);
    return (t: number): IAutoMovieVector3 | null => {
      const [resolved]: IAutoMovieResolvedBone[] = resolve(
        poseAt === undefined ? context.restPose : poseAt(t),
      );
      return resolved === undefined
        ? null
        : AutoMovieEngineVector3.add(
            context.position,
            // The FK walk starts at `pose.root.translation`, so its world
            // position already carries locomotion exactly once. Rotate that
            // model-space point into the staged facing, then translate to the
            // actor.
            AutoMovieEngineQuaternion.rotateVector(
              facing,
              resolved.worldPosition,
            ),
          );
    };
  }

  /**
   * Resolve an action's explicit body region, else its gesture-kind default,
   * verb default, or fullBody. Head-only and whole-body gesture defaults match
   * the actual reference gesture channels; explicit overrides remain
   * authoritative.
   */
  export function actionRegion(
    action: IAutoMovieActionCall,
  ): AutoMovieBodyRegion {
    return (
      action.region ??
      (action.verb === "gesture"
        ? REGION_BY_GESTURE[action.kind]
        : undefined) ??
      REGION_BY_VERB[action.verb] ??
      "fullBody"
    );
  }

  /**
   * Measure a humanoid body from its canonical rest rig and physical profile:
   * the joint heights, spacings, segment lengths and extents that motion laws
   * scale from (`IAutoMovieBodyMeasure`).
   *
   * The rig must stand at its canonical T-pose rest with +Y up, facing +Z and
   * the floor at Y = 0, so every height is the rest height above that floor;
   * lengths are joint-centre distances. Extents (stature, head, feet, chest,
   * limb radii) are read from the profile's colliders, and the hand breadth
   * across the hand colliders' knuckle line. Use
   * `measureAutoMovieHumanoidBodyWithSurfaces` when the body's surfaces are
   * needed too, so both are read in one pass.
   *
   * @param skeleton The rig at its canonical rest, metres.
   * @param profile The physical profile on the rig's bones.
   * @param neutral Prepared neutral collider bounds to reuse; read from the
   *   profile when omitted.
   * @returns The body's measure, metres and kilograms.
   * @throws {Error} When the rig lacks a humanoid bone the measure reads, or
   *   the profile lacks the segment of one.
   */
  export function measureAutoMovieHumanoidBody(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    neutral?: readonly IHumanoidNeutralBounds[],
  ): IAutoMovieBodyMeasure {
    const turnUp: (angle: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(BODY_UP);
    const rest: (IAutoMovieVector3 | undefined)[] = [];
    for (const bone of skeleton.bones)
      rest[AutoMovieEngineBoneIndex[bone.bone]] = AutoMovieEngineVector3.add(
        bone.parent === null
          ? AutoMovieEngineVector3.create(0, 0, 0)
          : rest[AutoMovieEngineBoneIndex[bone.parent]]!,
        bone.rest.translation,
      );
    function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
      const p: IAutoMovieVector3 | undefined =
        rest[AutoMovieEngineBoneIndex[bone]];
      if (p === undefined) throw new Error(`The humanoid lacks ${bone}`);
      return p;
    }
    function sides(read: (side: "left" | "right") => number): number {
      return (read("left") + read("right")) / 2;
    }
    const bone = (side: string, name: string): AutoMovieHumanoidBone =>
      `${side}${name}` as AutoMovieHumanoidBone;
    function distance(
      a: AutoMovieHumanoidBone,
      b: AutoMovieHumanoidBone,
    ): number {
      return AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(at(a), at(b)),
      );
    }
    // Each bone's first segment and that segment's bounds, by the bone's index.
    const segments: (IAutoMoviePhysicalSegment | undefined)[] = [];
    const extents: (IAutoMoviePhysicalShapeBounds.IResult | undefined)[] = [];
    let top: number = -Infinity;
    for (const [place, part] of profile.segments.entries()) {
      const extent: IAutoMoviePhysicalShapeBounds.IResult =
        neutral === undefined
          ? measureHumanoidNeutralBounds(part)
          : neutral[place]!;
      top = Math.max(top, extent.max.y);
      const index: number =
        AutoMovieEngineBoneIndex[part.bone as AutoMovieHumanoidBone];
      if (segments[index] !== undefined) continue;
      segments[index] = part;
      extents[index] = extent;
    }
    function find(
      name: AutoMovieHumanoidBone,
    ): IAutoMoviePhysicalSegment | undefined {
      return segments[AutoMovieEngineBoneIndex[name]];
    }
    function segment(name: AutoMovieHumanoidBone): IAutoMoviePhysicalSegment {
      const s: IAutoMoviePhysicalSegment | undefined = find(name);
      if (s === undefined)
        throw new Error(`The humanoid profile lacks ${name}`);
      return s;
    }
    function bounds(
      name: AutoMovieHumanoidBone,
    ): IAutoMoviePhysicalShapeBounds.IResult {
      const extent: IAutoMoviePhysicalShapeBounds.IResult | undefined =
        extents[AutoMovieEngineBoneIndex[name]];
      if (extent === undefined)
        throw new Error(`The humanoid profile lacks ${name}`);
      return extent;
    }
    function radius(name: AutoMovieHumanoidBone): number {
      return Math.max(
        ...segment(name).shapes.map(
          (shape: IAutoMoviePhysicalShape): number => {
            if (shape.kind === "box")
              return Math.min(
                shape.halfExtents.x,
                shape.halfExtents.y,
                shape.halfExtents.z,
              );
            if (shape.kind === "sphere" || shape.kind === "capsule")
              return shape.radius;
            if (shape.kind === "hull") {
              // Half the hull's least width: the narrowest slab between a face
              // plane and the vertex farthest behind it.
              const hull: IAutoMoviePhysicalHullFaces.IHull =
                AutoMovieEnginePhysics.physicalShapeHull(shape);
              let width: number = Infinity;
              for (const face of hull.faces) {
                let back: number = Infinity;
                for (const vertex of hull.vertices)
                  back = Math.min(
                    back,
                    AutoMovieEngineVector3.dot(face.normal, vertex),
                  );
                width = Math.min(width, face.offset - back);
              }
              return width / 2;
            }
            shape satisfies never;
            throw new Error("Unknown physical shape kind");
          },
        ),
      );
    }
    const head: IMeasureHumanoidBodyRunHead = bounds("head");
    const chest: IMeasureHumanoidBodyRunChest = bounds("chest");
    function hand(side: "left" | "right"): number {
      const wrist: IAutoMovieVector3 = at(bone(side, "Hand"));
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(wrist, at(bone(side, "LowerArm"))),
      );
      // The hand's colliders and, when the profile has them, its fingers'.
      const parts: AutoMovieHumanoidBone[] = [
        bone(side, "Hand"),
        ...profile.segments
          .map(
            (x: IAutoMoviePhysicalSegment): AutoMovieHumanoidBone =>
              x.bone as AutoMovieHumanoidBone,
          )
          .filter(
            (x: AutoMovieHumanoidBone): boolean =>
              x.startsWith(side) && /(Thumb|Index|Middle|Ring|Little)/.test(x),
          ),
      ];
      let far: number = 0;
      for (const part of parts) {
        const b: { min: IAutoMovieVector3; max: IAutoMovieVector3 } =
          bounds(part);
        for (const x of [b.min.x, b.max.x])
          for (const y of [b.min.y, b.max.y])
            for (const z of [b.min.z, b.max.z])
              far = Math.max(
                far,
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract({ x, y, z }, wrist),
                  axis,
                ),
              );
      }
      return far;
    }
    // Length, heel and breadth read the same foot/toe union.
    function foot(
      side: "left" | "right",
    ): IAutoMoviePhysicalShapeBounds.IResult {
      const rear: IMeasureHumanoidBodyRunRear = bounds(bone(side, "Foot"));
      if (find(bone(side, "Toes")) === undefined) return rear;
      const toes: IMeasureHumanoidBodyRunToes = bounds(bone(side, "Toes"));
      return {
        min: {
          x: Math.min(rear.min.x, toes.min.x),
          y: Math.min(rear.min.y, toes.min.y),
          z: Math.min(rear.min.z, toes.min.z),
        },
        max: {
          x: Math.max(rear.max.x, toes.max.x),
          y: Math.max(rear.max.y, toes.max.y),
          z: Math.max(rear.max.z, toes.max.z),
        },
      };
    }
    // A foot is narrowest square to its own long axis, across the metatarsal
    // heads, whatever toe-out its rest gives it; the body's lateral axis would
    // add the turned foot's length to its breadth. The narrowest horizontal
    // strip of a convex set lies flush with an edge of its plan hull, so each
    // edge normal of the colliders' plan points is a candidate, and each
    // candidate's breadth is read from the colliders' exact turned bounds.
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    function breadth(side: "left" | "right"): number {
      const parts: IAutoMoviePhysicalSegment[] = [
        segment(bone(side, "Foot")),
        ...(find(bone(side, "Toes")) === undefined
          ? []
          : [segment(bone(side, "Toes"))]),
      ];
      const points: IAutoMovieVector3[] = parts.flatMap(
        (part: IAutoMoviePhysicalSegment): IAutoMovieVector3[] =>
          part.shapes.flatMap(
            (shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] =>
              AutoMovieEnginePhysics.physicalShapeCore(shape).map(
                (local: IAutoMovieVector3): IAutoMovieVector3 =>
                  AutoMovieEngineVector3.add(
                    part.neutral.position,
                    AutoMovieEngineQuaternion.rotateVector(
                      part.neutral.rotation,
                      AutoMovieEngineVector3.add(
                        shape.transform.position,
                        AutoMovieEngineQuaternion.rotateVector(
                          shape.transform.rotation,
                          local,
                        ),
                      ),
                    ),
                  ),
              ),
          ),
      );
      const hull: IAutoMovieVector3[] = hullOf(points);
      // Each collider's exact bounds, prepared once; the turn is each edge's.
      const colliders: readonly {
        part: IAutoMoviePhysicalSegment;
        bounds: (
          pose: IAutoMovieRigidTransform,
        ) => IAutoMoviePhysicalShapeBounds.IResult;
      }[] = parts.flatMap((part: IAutoMoviePhysicalSegment) =>
        part.shapes.map((shape: IAutoMoviePhysicalShape) => ({
          part,
          bounds:
            preparePhysicalShapeBounds(shape),
        })),
      );
      let least: number = foot(side).max.x - foot(side).min.x;
      hull.forEach((point: IAutoMovieVector3, index: number): void => {
        const next: IAutoMovieVector3 = hull[(index + 1) % hull.length]!;
        const along: number = next.x - point.x;
        const across: number = next.z - point.z;
        if (along === 0 && across === 0) return;
        // Turn the edge's normal onto +X about +Y.
        const turn: IAutoMovieQuaternion = turnUp(
          (Math.atan2(-along, across) * 180) / Math.PI,
        );
        let min: number = Infinity;
        let max: number = -Infinity;
        for (const { part, bounds: boundsOf } of colliders) {
          const turned: IAutoMoviePhysicalShapeBounds.IResult = boundsOf({
            position: AutoMovieEngineQuaternion.rotateVector(
              turn,
              part.neutral.position,
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              turn,
              part.neutral.rotation,
            ),
          });
          min = Math.min(min, turned.min.x);
          max = Math.max(max, turned.max.x);
        }
        least = Math.min(least, max - min);
      });
      return least;
    }
    // The hand's breadth from its own colliders across the knuckle line (the
    // index knuckle's offset from the little finger's, square to the wrist-to-
    // middle-knuckle axis), the colliders turned so that line is +X. A rig with
    // a human identity replaces it with the identity's skin measure
    // (`AutoMovieMotionHumanBody.create`).
    function knuckleBreadth(side: "left" | "right"): number {
      const long: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          at(bone(side, "MiddleProximal")),
          at(bone(side, "Hand")),
        ),
      );
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        at(bone(side, "IndexProximal")),
        at(bone(side, "LittleProximal")),
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          offset,
          AutoMovieEngineVector3.scale(
            long,
            AutoMovieEngineVector3.dot(offset, long),
          ),
        ),
      );
      const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(across, {
        x: 1,
        y: 0,
        z: 0,
      });
      const sine: number = AutoMovieEngineVector3.length(axis);
      const turn: IAutoMovieQuaternion =
        sine < 1e-12
          ? across.x > 0
            ? { x: 0, y: 0, z: 0, w: 1 }
            : turnUp(180)
          : AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
              (Math.atan2(sine, across.x) * 180) / Math.PI,
            );
      const part: IAutoMoviePhysicalSegment = segment(bone(side, "Hand"));
      let min: number = Infinity;
      let max: number = -Infinity;
      for (const shape of part.shapes) {
        const turned: IAutoMoviePhysicalShapeBounds.IResult =
          preparePhysicalShapeBounds(shape)({
            position: AutoMovieEngineQuaternion.rotateVector(
              turn,
              part.neutral.position,
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              turn,
              part.neutral.rotation,
            ),
          });
        min = Math.min(min, turned.min.x);
        max = Math.max(max, turned.max.x);
      }
      return max - min;
    }
    const eyes: boolean =
      rest[AutoMovieEngineBoneIndex.leftEye] !== undefined &&
      rest[AutoMovieEngineBoneIndex.rightEye] !== undefined;
    return {
      stature: top,
      mass: profile.mass,
      hipHeight: sides(
        (s: "left" | "right"): number => at(bone(s, "UpperLeg")).y,
      ),
      hipHalfWidth: distance("leftUpperLeg", "rightUpperLeg") / 2,
      waistHeight: at("spine").y,
      chestHeight: at("chest").y,
      neckHeight: at("neck").y,
      headHeight: at("head").y,
      eyeHeight: eyes ? (at("leftEye").y + at("rightEye").y) / 2 : at("head").y,
      headRadius:
        Math.min(
          head.max.x - head.min.x,
          head.max.y - head.min.y,
          head.max.z - head.min.z,
        ) / 2,
      shoulderHeight: sides(
        (s: "left" | "right"): number => at(bone(s, "UpperArm")).y,
      ),
      shoulderHalfWidth: distance("leftUpperArm", "rightUpperArm") / 2,
      upperArm: sides((s: "left" | "right"): number =>
        distance(bone(s, "UpperArm"), bone(s, "LowerArm")),
      ),
      forearm: sides((s: "left" | "right"): number =>
        distance(bone(s, "LowerArm"), bone(s, "Hand")),
      ),
      hand: sides(hand),
      thigh: sides((s: "left" | "right"): number =>
        distance(bone(s, "UpperLeg"), bone(s, "LowerLeg")),
      ),
      shank: sides((s: "left" | "right"): number =>
        distance(bone(s, "LowerLeg"), bone(s, "Foot")),
      ),
      ankleHeight: sides(
        (s: "left" | "right"): number => at(bone(s, "Foot")).y,
      ),
      footLength: sides(
        (s: "left" | "right"): number => foot(s).max.z - foot(s).min.z,
      ),
      heel: sides(
        (s: "left" | "right"): number => at(bone(s, "Foot")).z - foot(s).min.z,
      ),
      footBreadth: sides(breadth),
      handBreadth: sides(knuckleBreadth),
      chestDepth: chest.max.z - chest.min.z,
      chestBreadth: chest.max.x - chest.min.x,
      upperArmRadius: sides((s: "left" | "right"): number =>
        radius(bone(s, "UpperArm")),
      ),
      forearmRadius: sides((s: "left" | "right"): number =>
        radius(bone(s, "LowerArm")),
      ),
      thighRadius: sides((s: "left" | "right"): number =>
        radius(bone(s, "UpperLeg")),
      ),
      shankRadius: sides((s: "left" | "right"): number =>
        radius(bone(s, "LowerLeg")),
      ),
    };
  }

  /**
   * Derive measure then surfaces with one synchronous unchanged-profile scope.
   * Bound preparation performs no shape work before its original observation;
   * source geometry must remain unchanged for the duration of this call. Both
   * returned records retain their ordinary independent ownership.
   */
  export function measureAutoMovieHumanoidBodyWithSurfaces(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
  ): AutoMovieEngineKinematics.IMeasuredBody {
    const neutral: readonly IHumanoidNeutralBounds[] =
      prepareHumanoidNeutralBounds(profile);
    const measure: IAutoMovieBodyMeasure =
      AutoMovieEngineKinematics.measureAutoMovieHumanoidBody(
        skeleton,
        profile,
        neutral,
      );
    const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces(
        skeleton,
        profile,
        neutral,
      );
    return { measure, surfaces };
  }

  /**
   * Resolve every anatomical region and contact socket of a canonical humanoid
   * onto its collision shapes, as bone-local frames that follow any pose.
   *
   * The rig must rest in the canonical VRM T-pose frame (+Y up, facing +Z, the
   * left toward +X). A region is defined by its bone, a station on the bone's
   * segment (a share of the way from the bone's joint toward a child joint, or
   * the centre of the bone's colliders) and an outward direction in the rest
   * frame; its point is where a ray from the station along the direction leaves
   * the bone's colliders (exact ray exits of spheres, capsules and boxes; the
   * colliders are convex and closed, so the union's exit is the largest and a
   * station on a face counts as inside), and its normal is the outward normal of
   * the collider it leaves there (surfaceNormal): the authored direction only
   * finds the point, as a contact frame's normal is the collision geometry's. A
   * normal read from the direction instead stood up to 44 degrees off the surface
   * (the nape's 24), so a palm laid flat on it sank its heel 14.8 mm into the
   * neck. This is how authored hit and touch locations are placed on character
   * physics bodies in game engines (a bone plus a local offset on its collider),
   * generalised so the offset comes from the body's own shapes and fits any size.
   * The palm, sole, heel and seat regions share their sockets' points, and every
   * digit's tip and pad ride its distal phalanx
   * (`humanoidDigitSurfaces`): the tip the exit of a ray along the
   * phalanx, the pad that of a ray from its middle toward the palm. Sockets of
   * the foot, seat and back are read from the exact axis bounds of their
   * segment's colliders at rest (heel at the back of the sole, ball under the toe
   * joint, toe at the front, sole at the middle, seat under the pelvis, back
   * behind the thorax; when the profile gives the toes their own segment, the toe
   * socket is the front of the toes' colliders on the sole's plane and rides the
   * toes bone, so it bends at the ball and bears when the heel rises about the
   * toes' joint); the palm is the ray exit below the palm's middle, the grip lies
   * 0.025 m out from it, the radius of a 50 mm handle, the power grip's optimal
   * handle size (Grant, Habes and Steward 1992), and the fist lies 0.012 m ahead
   * of the middle knuckle, the metacarpal head's radius.
   *
   * A frame is bone-local: `point` and `normal` (and a socket's `forward`) are
   * expressed in the bone's rest frame relative to its joint, so its world frame
   * under any pose is the bone's world position plus its world rotation applied
   * to them.
   *
   * Bilateral regions and sockets (and the spleen, the liver's twin) use the
   * exact median reflection of their right twin. Stock feet whose plant sites
   * differ across sides retain the frames measured on each foot's own hulls.
   * @param skeleton The canonical rig.
   * @param profile Its physical profile, segments keyed by rig bones.
   * @param neutral Optional genuine internal unchanged-profile bounds epoch,
   * owned and released by measureAutoMovieHumanoidBody.withSurfaces.
   * @returns Every region and socket.
   * When a bone or segment a definition needs is missing, or a
   * ray misses its colliders.
   */
  export function resolveAutoMovieHumanoidSurfaces(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    neutral?: readonly IHumanoidNeutralBounds[],
  ): IAutoMovieHumanoidSurfaces.ISurfaces {
    const rays: AutoMovieEngineHumanoidSurfaceRays.ITools =
      AutoMovieEngineHumanoidSurfaceRays.prepareTools(
        skeleton,
        profile,
        neutral,
      );
    const { at, bounds, local, exit, surface } = rays;

    const regions = {} as Record<
      AutoMovieHumanoidRegion,
      IAutoMovieHumanoidSurfaces.IFrame
    >;
    for (const {
      region: name,
      definition: def,
    } of AutoMovieEngineHumanoidSurfaceRegions.LIST) {
      const origin: IAutoMovieVector3 = regionRayOrigin(
        profile,
        rays,
        name,
        def.station,
      );
      const hit: IAutoMovieHumanoidSurfaceRays.ISurfacePoint = surface(
        def.station.bone,
        origin,
        def.direction,
      );
      regions[name] = local(def.station.bone, hit.point, hit.normal);
    }

    const sockets = {} as Record<
      AutoMovieHumanoidSocket,
      IAutoMovieHumanoidSurfaces.IFrame
    >;
    const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
    const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    for (const Side of ["Left", "Right"] as const) {
      const side: string = Side.toLowerCase();
      function bone(name: string): AutoMovieHumanoidBone {
        return `${side}${name}` as AutoMovieHumanoidBone;
      }
      const fingers: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(
          at(bone("MiddleProximal")).worldPosition,
          at(bone("Hand")).worldPosition,
        ),
      );
      const palmOrigin: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        at(bone("Hand")).worldPosition,
        at(bone("MiddleProximal")).worldPosition,
      )(0.5);
      const palm: IAutoMovieVector3 = exit(bone("Hand"), palmOrigin, down);
      sockets[`palm${Side}` as AutoMovieHumanoidSocket] = local(
        bone("Hand"),
        palm,
        down,
        fingers,
      );
      const knuckle: IAutoMovieVector3 = at(
        bone("MiddleProximal"),
      ).worldPosition;
      sockets[`grip${Side}` as AutoMovieHumanoidSocket] = local(
        bone("Hand"),
        AutoMovieEngineVector3.add(
          exit(bone("Hand"), knuckle, down),
          AutoMovieEngineVector3.scale(down, GRIP_RADIUS),
        ),
        down,
        forward,
      );
      sockets[`fist${Side}` as AutoMovieHumanoidSocket] = local(
        bone("Hand"),
        AutoMovieEngineVector3.add(
          knuckle,
          AutoMovieEngineVector3.scale(fingers, KNUCKLE_RADIUS),
        ),
        fingers,
        down,
      );
      const foot = bounds(bone("Foot"));
      const ankle: IAutoMovieVector3 = at(bone("Foot")).worldPosition;
      const toes: IAutoMovieVector3 = at(bone("Toes")).worldPosition;
      const jointed: boolean = profile.segments.some(
        (x: IAutoMoviePhysicalSegment): boolean => x.bone === bone("Toes"),
      );
      const front = jointed ? bounds(bone("Toes")) : foot;
      function sole(z: number): IAutoMovieVector3 {
        return {
          x: ankle.x,
          y: foot.min.y,
          z,
        };
      }
      sockets[`heel${Side}` as AutoMovieHumanoidSocket] = local(
        bone("Foot"),
        sole(foot.min.z),
        down,
        forward,
      );
      sockets[`ball${Side}` as AutoMovieHumanoidSocket] = local(
        bone("Foot"),
        { x: toes.x, y: foot.min.y, z: toes.z },
        down,
        forward,
      );
      sockets[`toe${Side}` as AutoMovieHumanoidSocket] = local(
        jointed ? bone("Toes") : bone("Foot"),
        { x: ankle.x, y: foot.min.y, z: front.max.z },
        down,
        forward,
      );
      sockets[`sole${Side}` as AutoMovieHumanoidSocket] = local(
        bone("Foot"),
        sole((foot.min.z + front.max.z) / 2),
        down,
        forward,
      );
    }
    const pelvis = bounds("hips");
    sockets.seat = local(
      "hips",
      { x: 0, y: pelvis.min.y, z: (pelvis.min.z + pelvis.max.z) / 2 },
      down,
      forward,
    );

    // Contact points the body presents are regions too: the palm, the sole,
    // the heel and the seat take their sockets' points, and each digit's tip
    // and pad ride its distal phalanx.
    regions.seat = { ...sockets.seat };
    for (const Side of ["Left", "Right"] as const) {
      regions[`palm${Side}` as AutoMovieHumanoidRegion] = {
        ...sockets[`palm${Side}` as AutoMovieHumanoidSocket],
      };
      regions[`sole${Side}` as AutoMovieHumanoidRegion] = {
        ...sockets[`sole${Side}` as AutoMovieHumanoidSocket],
      };
      regions[`heel${Side}` as AutoMovieHumanoidRegion] = {
        ...sockets[`heel${Side}` as AutoMovieHumanoidSocket],
      };
    }
    Object.assign(
      regions,
      AutoMovieEngineKinematics.autoMovieHumanoidDigitSurfaces(
        { at, local, surface },
        profile,
      ),
    );
    const thorax = bounds("chest");
    sockets.back = local(
      "chest",
      { x: 0, y: (thorax.min.y + thorax.max.y) / 2, z: thorax.min.z },
      { x: 0, y: 0, z: -1 },
      { x: 0, y: 1, z: 0 },
    );
    // Each region's extent about its point.
    const radii: Record<AutoMovieHumanoidRegion, number> =
      AutoMovieEngineKinematics.autoMovieHumanoidSurfaceExtents(
        regions,
        at,
        bounds,
      );
    for (const name of Object.keys(regions) as AutoMovieHumanoidRegion[])
      regions[name] = { ...regions[name], radius: radii[name] };
    // The stock profile names its visible heel hull from the subtalar module.
    // These feet admit independent dimensions. Use their own sites when the
    // difference exceeds surface rounding, and retain exact mirrors otherwise.
    const leftFootSites: readonly AutoMovieHumanoidSocket[] = [
      "heelLeft",
      "ballLeft",
      "toeLeft",
      "soleLeft",
    ];
    const stockFoot: boolean = profile.segments.some(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === "leftFoot" &&
        segment.shapes.some(
          (shape: IAutoMoviePhysicalShape): boolean =>
            shape.kind === "hull" &&
            (shape.id === "leftSubtalar" ||
              shape.id.startsWith("leftSubtalar.")),
        ),
    );
    const sidedFeet: boolean =
      stockFoot &&
      leftFootSites.some((name: AutoMovieHumanoidSocket): boolean => {
        const left: IAutoMovieVector3 = sockets[name].point;
        const twin: AutoMovieHumanoidSocket = name.replace(
          /Left$/,
          "Right",
        ) as AutoMovieHumanoidSocket;
        const right: IAutoMovieVector3 = sockets[twin].point;
        return (
          Math.hypot(left.x + right.x, left.y - right.y, left.z - right.z) >
          SURFACE_BOUNDARY
        );
      });
    for (const name of Object.keys(regions) as AutoMovieHumanoidRegion[]) {
      if (sidedFeet && (name === "heelLeft" || name === "soleLeft")) continue;
      const right: AutoMovieHumanoidRegion | undefined =
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceTwin(name);
      if (right !== undefined)
        regions[name] =
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceMirrored(
            regions[right],
          );
    }
    for (const name of Object.keys(sockets) as AutoMovieHumanoidSocket[])
      if (
        name.endsWith("Left") &&
        (!sidedFeet || !leftFootSites.includes(name))
      )
        sockets[name] =
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceMirrored(
            sockets[name.replace(/Left$/, "Right") as AutoMovieHumanoidSocket],
          );
    // A median frame is its own mirror image, so its lateral components are
    // nought to the bit: a left act mirrored to the right reads the very
    // frame a right act does, whatever the rounding of the rays.
    for (const name of Object.keys(regions) as AutoMovieHumanoidRegion[])
      if (AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceMedian(name))
        regions[name] =
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceCentred(
            regions[name],
          );
    for (const name of Object.keys(sockets) as AutoMovieHumanoidSocket[])
      if (!name.endsWith("Left") && !name.endsWith("Right"))
        sockets[name] =
          AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceCentred(
            sockets[name],
          );
    return { regions, sockets };
  }

  /**
   * Prepare a frame's fresh world point in metres, with no direction reads.
   * Parent-position reference is read before rotation; its XYZ sums follow the
   * same order.
   */
  export function prepareResolveAutoMovieHumanoidSurfacePoint(
    frame: IAutoMovieHumanoidSurfaces.IFrame,
  ): (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ) => IAutoMovieVector3 {
    const local: IAutoMovieVector3 = frame.point;
    return (
      bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
    ): IAutoMovieVector3 => {
      const origin: IAutoMovieVector3 = bone.worldPosition;
      const placed: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        bone.worldRotation,
        local,
      );
      placed.x = origin.x + placed.x;
      placed.y = origin.y + placed.y;
      placed.z = origin.z + placed.z;
      return placed;
    };
  }
  /**
   * Prepare a frame's fresh world normal; no point, parent position or forward
   * field is observed.
   */
  export function prepareResolveAutoMovieHumanoidSurfaceNormal(
    frame: Pick<IAutoMovieHumanoidSurfaces.IFrame, "normal">,
  ): (bone: Pick<IAutoMovieResolvedBone, "worldRotation">) => IAutoMovieVector3 {
    const local: IAutoMovieVector3 = frame.normal;
    return (
      bone: Pick<IAutoMovieResolvedBone, "worldRotation">,
    ): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, local);
  }
  /**
   * Prepare a bone-local point and normal's place in world coordinates.
   */
  export function prepareResolveAutoMovieHumanoidSurfacePointNormal(
    frame: IAutoMovieHumanoidSurfaces.IFrame,
  ): (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ) => Omit<IAutoMovieHumanoidSurfaces.IPlaceResult, "forward"> {
    const point: (
      bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
    ) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        frame,
      );
    const normal: (
      bone: Pick<IAutoMovieResolvedBone, "worldRotation">,
    ) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceNormal(
        frame,
      );
    return (
      bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
    ): Omit<IAutoMovieHumanoidSurfaces.IPlaceResult, "forward"> => ({
      point: point(bone),
      normal: normal(bone),
    });
  }
  /**
   * Prepare a complete bone-local surface frame's place in world coordinates.
   *
   * @param frame The bone-local frame.
   * @returns The reader of the bone's resolved world placement: world point
   *   (metres) and unit normal.
   */
  export function prepareResolveAutoMovieHumanoidSurfacePlace(
    frame: IAutoMovieHumanoidSurfaces.IFrame,
  ): (
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ) => IAutoMovieHumanoidSurfaces.IPlaceResult {
    const place: (
      bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
    ) => Omit<IAutoMovieHumanoidSurfaces.IPlaceResult, "forward"> =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
        frame,
      );
    const forward: IAutoMovieVector3 | undefined = frame.forward;
    return (
      bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
    ): IAutoMovieHumanoidSurfaces.IPlaceResult => {
      const placed: IAutoMovieHumanoidSurfaces.IPlaceResult = place(bone);
      if (forward !== undefined)
        placed.forward = AutoMovieEngineQuaternion.rotateVector(
          bone.worldRotation,
          forward,
        );
      return placed;
    };
  }
  /**
   * Whether the named region is defined by a ray exit.
   *
   * @param region The region.
   * @returns False for the palms, soles, heels, seat and the digits' tips and pads, which take a socket's point or a phalanx's line.
   */
  export function resolveAutoMovieHumanoidSurfaceRayed(
    region: AutoMovieHumanoidRegion,
  ): boolean {
    return AutoMovieEngineHumanoidSurfaceRegions.TABLE[region] !== undefined;
  }
  /**
   * Prepare a surface frame offset on its tangent plane.
   *
   * @param skeleton The canonical rig.
   * @param profile Its physical profile, segments keyed by rig bones.
   * @param region A region placed by a ray: every region but the palms, soles, heels, seat and the digits' tips and pads.
   * @returns The reader of the offset on the region's tangent plane: the
   *   bone-local frame of the surface point.
   * @throws {Error} When the region is not placed by a ray, or a bone or segment it needs is missing.
   */
  export function prepareResolveAutoMovieHumanoidSurfaceOffset(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
    region: AutoMovieHumanoidRegion,
  ): (
    tangent: IAutoMovieHumanoidSurfaces.ITangent,
  ) => IAutoMovieHumanoidSurfaces.IFrame {
    const def: IAutoMovieHumanoidSurfaceRegions.IDefinition | undefined =
      AutoMovieEngineHumanoidSurfaceRegions.TABLE[region];
    if (def === undefined)
      throw new Error(`The region ${region} is not placed by a ray`);
    // A left region's surface point is its right twin's mirrored, the twin's
    // `out` the mirror of this one's, so the two sides stay mirror images.
    const right: AutoMovieHumanoidRegion | undefined =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceTwin(region);
    if (right !== undefined) {
      const twin: (
        tangent: IAutoMovieHumanoidSurfaces.ITangent,
      ) => IAutoMovieHumanoidSurfaces.IFrame =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfaceOffset(
          skeleton,
          profile,
          right,
        );
      return (
        tangent: IAutoMovieHumanoidSurfaces.ITangent,
      ): IAutoMovieHumanoidSurfaces.IFrame =>
        AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaceMirrored(
          twin({ up: tangent.up, out: -tangent.out }),
        );
    }
    const rays: AutoMovieEngineHumanoidSurfaceRays.ITools =
      AutoMovieEngineHumanoidSurfaceRays.prepareTools(skeleton, profile);
    const { local, exit, surface } = rays;
    const origin: IAutoMovieVector3 = regionRayOrigin(
      profile,
      rays,
      region,
      def.station,
    );
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      def.direction,
    );
    const reference: IAutoMovieVector3 =
      Math.abs(d.y) > 0.9 ? { x: 0, y: 0, z: 1 } : { x: 0, y: 1, z: 0 };
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(
        reference,
        AutoMovieEngineVector3.scale(
          d,
          AutoMovieEngineVector3.dot(reference, d),
        ),
      ),
    );
    const out: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, d);
    const left: IAutoMovieVector3 = exit(def.station.bone, origin, d);
    return (
      tangent: IAutoMovieHumanoidSurfaces.ITangent,
    ): IAutoMovieHumanoidSurfaces.IFrame => {
      const ray: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          left,
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(up, tangent.up),
            AutoMovieEngineVector3.scale(out, tangent.out),
          ),
        ),
        origin,
      );
      const toward: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(ray) > SURFACE_BOUNDARY ? ray : d;
      const hit: IAutoMovieHumanoidSurfaceRays.ISurfacePoint = surface(
        def.station.bone,
        origin,
        toward,
      );
      return local(def.station.bone, hit.point, hit.normal);
    };
  }
  /**
   * Read the mirrored partner of a surface region, when it has one.
   *
   * @param region The region.
   * @returns Its right twin, when it is a left region.
   */
  export function resolveAutoMovieHumanoidSurfaceTwin(
    region: AutoMovieHumanoidRegion,
  ): AutoMovieHumanoidRegion | undefined {
    if (region === "spleen") return "liver";
    return region.endsWith("Left")
      ? (region.replace(/Left$/, "Right") as AutoMovieHumanoidRegion)
      : undefined;
  }
  /**
   * Whether a surface region lies on the body's median plane.
   *
   * @param region The region.
   * @returns Whether it is median.
   */
  export function resolveAutoMovieHumanoidSurfaceMedian(
    region: AutoMovieHumanoidRegion,
  ): boolean {
    return (
      !region.endsWith("Left") &&
      !region.endsWith("Right") &&
      region !== "liver" &&
      region !== "spleen"
    );
  }
  /**
   * Center a surface frame on the median plane.
   *
   * @param frame The frame.
   * @returns The frame, its own mirror image.
   */
  export function resolveAutoMovieHumanoidSurfaceCentred(
    frame: IAutoMovieHumanoidSurfaces.IFrame,
  ): IAutoMovieHumanoidSurfaces.IFrame {
    function plane(v: IAutoMovieVector3): IAutoMovieVector3 {
      return {
        x: 0,
        y: v.y,
        z: v.z,
      };
    }
    return {
      ...frame,
      point: plane(frame.point),
      normal: plane(frame.normal),
      ...(frame.forward === undefined ? {} : { forward: plane(frame.forward) }),
    };
  }
  /**
   * A frame's mirror image in the median plane: on the other side's bone, its
   * point, normal and forward with their lateral component negated. A rest
   * frame mirrored across the median plane (`M R M`) maps a bone-local vector
   * to the same vector with its lateral component negated, so the mirror is
   * exact.
   * @param frame The frame.
   * @returns Its mirror image.
   */
  export function resolveAutoMovieHumanoidSurfaceMirrored(
    frame: IAutoMovieHumanoidSurfaces.IFrame,
  ): IAutoMovieHumanoidSurfaces.IFrame {
    function flip(v: IAutoMovieVector3): IAutoMovieVector3 {
      return {
        x: -v.x,
        y: v.y,
        z: v.z,
      };
    }
    return {
      ...frame,
      bone: (frame.bone.startsWith("left")
        ? `right${frame.bone.slice(4)}`
        : frame.bone.startsWith("right")
          ? `left${frame.bone.slice(5)}`
          : frame.bone) as AutoMovieHumanoidBone,
      point: flip(frame.point),
      normal: flip(frame.normal),
      ...(frame.forward === undefined ? {} : { forward: flip(frame.forward) }),
    };
  }

  /**
   * Snapshot one mass model for a synchronous physical planning operation.
   *
   * Preparation validates SI model values and copies every local numeric
   * prerequisite. A prepared model therefore keeps its meaning if its source is
   * edited, while every requested posed bone is still read at its actual value.
   */
  export function prepareAutoMovieMassModel(
    source: IAutoMovieResolveCenterOfMass.IModel,
  ): IPreparedMassModel {
    const segments: IAutoMovieResolveCenterOfMass.ISegment[] =
      source.segments.map(
        (
          segment: IAutoMovieResolveCenterOfMass.ISegment,
        ): IAutoMovieResolveCenterOfMass.ISegment => {
          const copied: IAutoMovieResolveCenterOfMass.ISegment = {
            bone: segment.bone,
            mass: segment.mass,
            point: copyVector(segment.point),
            inertia: copyVector(segment.inertia),
            axes: copyQuaternion(segment.axes),
          };
          if (
            copied.mass < 0 ||
            copied.inertia.x < 0 ||
            copied.inertia.y < 0 ||
            copied.inertia.z < 0 ||
            Math.hypot(
              copied.axes.x,
              copied.axes.y,
              copied.axes.z,
              copied.axes.w,
            ) <= 0
          )
            throw new Error(
              `The prepared mass model needs nonnegative mass and inertia and a nonzero frame for ${copied.bone}`,
            );
          return copied;
        },
      );
    const mass: number = segments.reduce(
      (sum: number, segment: IAutoMovieResolveCenterOfMass.ISegment): number =>
        sum + segment.mass,
      0,
    );
    if (mass <= 0 || !Object.is(mass, source.mass))
      throw new Error(
        "The prepared mass model needs its positive segment mass sum",
      );
    const model: IAutoMovieResolveCenterOfMass.IModel = { mass, segments };
    const indices: readonly number[] = segmentIndices(model);
    const mean: (
      read: (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
        index: number,
      ) => IAutoMovieVector3,
    ) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMean(model);
    const places: readonly ((
      bone: IAutoMovieResolvedBone,
    ) => IAutoMovieVector3)[] = segments.map(
      (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
      ): ((bone: IAutoMovieResolvedBone) => IAutoMovieVector3) =>
        prepareSegmentPoint(segment),
    );
    const posed: readonly ((
      bones: IAutoMovieResolvedBones,
    ) => IAutoMovieResolvedBone)[] = segments.map(
      (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
        at: number,
      ): ((bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBone) =>
        preparePosedSegmentBone(segment, indices[at]!),
    );
    const bones: AutoMovieHumanoidBone[] = [];
    segments.forEach(
      (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
        at: number,
      ): void => {
        if (indices.indexOf(indices[at]!) === at) bones.push(segment.bone);
      },
    );
    return {
      type: "prepared-mass-model",
      model,
      bones,
      pose: (
        resolved: IAutoMovieResolvedBones,
      ): AutoMovieEngineKinematics.IPosedBody => {
        const parts: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
        const centre: IAutoMovieVector3 = mean(
          (
            segment: IAutoMovieResolveCenterOfMass.ISegment,
            at: number,
          ): IAutoMovieVector3 => {
            const bone: IAutoMovieResolvedBone = posed[at]!(resolved);
            const point: IAutoMovieVector3 = places[at]!(bone);
            parts.push({
              mass: segment.mass,
              centerOfMass: copyVector(point),
              inertia: copyVector(segment.inertia),
              inertiaRotation: AutoMovieEngineQuaternion.multiply(
                bone.worldRotation,
                segment.axes,
              ),
            });
            return point;
          },
        );
        return { parts, centre };
      },
      place: (resolved: IAutoMovieResolvedBones): IAutoMovieVector3 =>
        mean(
          (
            _segment: IAutoMovieResolveCenterOfMass.ISegment,
            at: number,
          ): IAutoMovieVector3 => places[at]!(posed[at]!(resolved)),
        ),
    };
  }
  /**
   * A prepared mass model from {@link prepareAutoMovieMassModel}: a snapshot of
   * the model's numbers that later edits of its source leave unchanged.
   */
  export interface IPreparedMassModel {
    /** The record's kind. */
    readonly type: "prepared-mass-model";

    /** The admitted copy of the model. */
    readonly model: IAutoMovieResolveCenterOfMass.IModel;

    /**
     * The segment-bearing bones of this model, each once in segment order, for
     * demand-driven FK. Ancestors remain the FK owner's responsibility, and no
     * segment is filtered by size or mass.
     */
    readonly bones: readonly AutoMovieHumanoidBone[];

    /**
     * Read fresh rigid parts and their ordered mass-weighted centre in the
     * supplied bones' common frame. A mass point follows its bone's position and
     * unit rotation, its principal frame is the bone's rotation times the fixed
     * local axes, and the ordered mass mean gives the centre. A missing bone
     * throws.
     */
    readonly pose: (
      bones: IAutoMovieResolvedBones,
    ) => AutoMovieEngineKinematics.IPosedBody;

    /**
     * The centre in the actual bones' common frame, metres: the same segmental
     * mass mean and point transform as the pose, without principal frames or
     * rigid-part records. A missing bone throws.
     */
    readonly place: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3;
  }

  /** A body's measure and its surfaces, read in one pass. */
  export interface IMeasuredBody {
    /** The body's measure, metres and kilograms. */
    measure: IAutoMovieBodyMeasure;

    /** The body's surface frames and contact sockets. */
    surfaces: IAutoMovieHumanoidSurfaces.ISurfaces;
  }

  /**
   * Exact axis bounds in world metres; every outward copy owns its vectors.
   */
  export interface IHumanoidNeutralBounds {
    /**
     * Axis minima, world metres.
     */
    min: IAutoMovieVector3;

    /**
     * Axis maxima, world metres.
     */
    max: IAutoMovieVector3;
  }
  /**
   * Resolve a body's mass model: every profile segment's mass and centre of mass
   * as a point riding its bone, so the whole-body centre of mass of any pose is
   * the mass-weighted mean of those points (the segmental method of biomechanics,
   * Winter, Biomechanics and Motor Control of Human Movement, ch. 4).
   *
   * A segment's centre of mass is read at rest from its neutral frame and stored
   * relative to its bone's rest joint in the bone's rest frame, the same
   * bone-local convention as the surface frames, so posing it is the bone's world
   * position plus its world rotation applied to the stored point.
   * @param skeleton The rig.
   * @param profile Its physical profile, segments keyed by rig bones.
   * @returns The mass model.
   * When a segment's bone is not in the rig or the profile has no
   * positive mass.
   */
  export function resolveAutoMovieCenterOfMass(
    skeleton: IAutoMovieSkeleton,
    profile: IAutoMoviePhysicalProfile,
  ): IAutoMovieResolveCenterOfMass.IModel {
    return massModelFromRest(
      profile,
      AutoMovieEngineKinematics.prepareResolvePose(skeleton)({
        skeleton: skeleton.id,
        root: null,
        joints: [],
      }),
    );
  }
  /** Pendulum length as a share of hip height. */
  export const AUTO_MOVIE_CENTER_OF_MASS_PENDULUM: number = 1.34;
  /**
   * Derive this profile's bone-local model against a genuine immutable rig. The
   * producer supplies actual root-null, identity-articulation rest frames with
   * the ordinary parent-first arithmetic, then the same segmental constructor
   * performs all original missing-bone and positive-mass checks. Later
   * source-rig edits do not alter that snapshot; recreate the body/rig to adopt
   * them. The profile is read currently and must belong to that rig. Public
   * rig.resolve replacement cannot inject derived frames here. Fresh rest
   * copies and their map are call-local; model points/axes are fresh, and
   * principal moments retain their original profile ownership.
   */
  export function resolveAutoMovieCenterOfMassFromRig(
    rig: IAutoMovieSkeletonPoseResolution.IRig,
    profile: IAutoMoviePhysicalProfile,
  ): IAutoMovieResolveCenterOfMass.IModel {
    return massModelFromRest(
      profile,
      AutoMovieEngineSkeletonPose.preparedSkeletonRest(rig),
    );
  }
  /**
   * Pendulum length as a share of hip height.
   *
   * @param hipHeight The body's hip height, metres.
   * @returns The pendulum's length, metres.
   */
  export function resolveAutoMovieCenterOfMassPendulum(
    hipHeight: number,
  ): number {
    return (
      AutoMovieEngineKinematics.AUTO_MOVIE_CENTER_OF_MASS_PENDULUM * hipHeight
    );
  }
  /**
   * Inverted-pendulum frequency at a hip height.
   *
   * @param length The pendulum's length, metres; positive.
   * @param gravity Gravitational acceleration, m/s²; 9.80665 when absent.
   * @returns Radians per second.
   * @throws {Error} When the length or gravity is not positive.
   */
  export function resolveAutoMovieCenterOfMassFrequency(
    length: number,
    gravity: number = AutoMovieEngineGravity.STANDARD,
  ): number {
    if (length <= 0 || gravity <= 0)
      throw new Error(
        `The inverted pendulum needs a positive length and gravity, got ${length} and ${gravity}`,
      );
    return Math.sqrt(gravity / length);
  }
  /**
   * Prepare a model's centre of mass under a resolved pose.
   *
   * @param model The mass model.
   * @returns The reader of the posed bones, world frame: the centre of mass,
   *   world metres.
   * @throws {Error} When a segment's bone is not posed.
   */
  export function prepareResolveAutoMovieCenterOfMassPlace(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
    const indices: readonly number[] = segmentIndices(model);
    const mean: (
      read: (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
        index: number,
      ) => IAutoMovieVector3,
    ) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMean(model);
    const points: readonly ((
      bone: IAutoMovieResolvedBone,
    ) => IAutoMovieVector3)[] = model.segments.map(
      (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
      ): ((bone: IAutoMovieResolvedBone) => IAutoMovieVector3) =>
        AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPoint(
          segment,
        ),
    );
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 =>
      mean(
        (
          s: IAutoMovieResolveCenterOfMass.ISegment,
          at: number,
        ): IAutoMovieVector3 => {
          const bone: IAutoMovieResolvedBone | undefined = bones[indices[at]!];
          if (bone === undefined)
            throw new Error(
              `The centre of mass needs the posed bone ${s.bone}`,
            );
          return points[at]!(bone);
        },
      );
  }
  /**
   * Prepare one segment's bone-local centre posed in the bone's common frame, metres.
   *
   * The caller supplies this segment's bone with a unit world rotation and owns
   * missing-bone admission. Quaternion rotation returns a fresh point, so
   * adding worldPosition before that point in each component preserves the
   * placement arithmetic without copying another vector. Neither the segment's
   * local point nor any bone field is changed or retained.
   */
  export function prepareResolveAutoMovieCenterOfMassPoint(
    segment: IAutoMovieResolveCenterOfMass.ISegment,
  ): (bone: IAutoMovieResolvedBone) => IAutoMovieVector3 {
    const local: IAutoMovieVector3 = segment.point;
    return (bone: IAutoMovieResolvedBone): IAutoMovieVector3 => {
      const origin: IAutoMovieVector3 = bone.worldPosition;
      const posed: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        bone.worldRotation,
        local,
      );
      posed.x = origin.x + posed.x;
      posed.y = origin.y + posed.y;
      posed.z = origin.z + posed.z;
      return posed;
    };
  }
  /**
   * Prepare the model's mass-weighted centre from already posed segment points.
   *
   * Placement and momentum use the same segment-order sum and total mass. The
   * reader is called once per segment in model order, with its index, and
   * returns a centre in the caller's common frame, metres. Neither the reader
   * nor its points are retained; admission remains with its caller.
   */
  export function prepareResolveAutoMovieCenterOfMassMean(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (
    read: (
      segment: IAutoMovieResolveCenterOfMass.ISegment,
      index: number,
    ) => IAutoMovieVector3,
  ) => IAutoMovieVector3 {
    return (
      read: (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
        index: number,
      ) => IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (let i: number = 0; i < model.segments.length; i++) {
        const s: IAutoMovieResolveCenterOfMass.ISegment = model.segments[i]!;
        const p: IAutoMovieVector3 = read(s, i);
        x += s.mass * p.x;
        y += s.mass * p.y;
        z += s.mass * p.z;
      }
      return { x: x / model.mass, y: y / model.mass, z: z / model.mass };
    };
  }
  /**
   * Prepare the extrapolated centre of mass (XCoM) of Hof, Gazendam and Sinke (2005,
   * "The condition for dynamic stability", J. Biomech. 38): the centre of mass
   * plus its velocity over the inverted pendulum's eigenfrequency, `x + v / ?0`
   * with `?0 = sqrt(g / l)` (`frequency`), where `l` is the pendulum length
   * (Hof takes the leg length, `pendulum`).
   *
   * The scaled velocity is fresh, so the same ordered centre-plus-offset sums
   * reuse it without another vector or any mutation of either input.
   * @param length The pendulum length, metres; positive.
   * @param gravity Gravitational acceleration, m/s²; standard gravity
   * (`AutoMovieEngineGravity.STANDARD`) when absent.
   * @returns The reader of the centre of mass, world metres, and its velocity,
   * metres per second: the extrapolated centre of mass, world metres.
   * When the length or gravity is not positive.
   */
  export function prepareResolveAutoMovieCenterOfMassExtrapolate(
    length: number,
    gravity: number = AutoMovieEngineGravity.STANDARD,
  ): (com: IAutoMovieVector3, velocity: IAutoMovieVector3) => IAutoMovieVector3 {
    const factor: number =
      1 /
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
        length,
        gravity,
      );
    return (
      com: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        velocity,
        factor,
      );
      offset.x = com.x + offset.x;
      offset.y = com.y + offset.y;
      offset.z = com.z + offset.z;
      return offset;
    };
  }
  /**
   * Prepare the margin of stability against a support hull.
   *
   * @param support The support contact points, world metres.
   * @returns The reader of the point, world metres, its height ignored: the
   *   signed margin, metres.
   * @throws {Error} When there is no support point.
   */
  export function prepareResolveAutoMovieCenterOfMassMargin(
    support: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => number {
    if (support.length === 0)
      throw new Error("The margin of stability needs a support point");
    const hull: IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D()(support);
    const nearest: ReturnType<typeof AutoMovieEngineMath.prepareNearestHullEdge> =
      AutoMovieEngineMath.prepareNearestHullEdge(hull);
    const inside: (point: IAutoMovieVector3) => boolean =
      AutoMovieEngineMath.preparePointInHull(hull);
    return (point: IAutoMovieVector3): number => {
      const distance: number = nearest(point).distance;
      return hull.length >= 3 && inside(point) ? distance : -distance;
    };
  }

  /**
   * Prepare linear and angular momentum of a posed body from two of its poses an
   * interval apart, at the interval's middle, read from the mass model
   * `resolveAutoMovieCenterOfMass` builds once per body: every profile segment a
   * rigid part riding its bone, with its mass, centre and principal inertia.
   *
   * Airborne rotation, the response to an impulse and a pair's balance read the
   * momenta and the composite tensor about the centre of mass (#3422). Units are
   * kilograms, metres and seconds: linear momentum in kg m/s, angular momentum in
   * kg m²/s, in the frame the bones are given in (the world, or a root's own
   * frame when a caller passes root-frame bones).
   *
   * Each segment's velocity is the chord of its centre over the interval and its
   * angular velocity the rotation vector of its relative turn `Q1 Q0⁻¹`, taken on
   * the shorter arc (`AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector`), over the interval:
   * both are central differences about the middle, with second-order error in
   * the interval for sufficiently smooth segment trajectories. Each segment's
   * position and principal frame are read at the middle (the mean of its centres
   * and the half-way slerp of its frames), and the angular momentum about the
   * middle's centre of mass is `Σ m (c - C) × v + R diag(I) Rᵀ ω`, the segments'
   * orbital and spin momenta. A rigid turn of the whole body by `θ` over the
   * interval introduces an `O(θ²)` orbital error through the mean positions and
   * velocity chords. The logarithmic spin rate has no such universal scalar bias,
   * and the complete relative momentum error depends on the mass distribution and
   * motion; this stencil does not certify a relative error budget for a chosen
   * interval.
   * @param model The body's mass model.
   * @returns The reader of the posed bones at the interval's start and at its
   * end and the interval's length, seconds, positive: the momenta.
   * When the interval is not positive or a segment's bone is not
   * posed in both.
   */
  export function prepareResolveAutoMovieMomentum(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (
    before: IAutoMovieResolvedBones,
    after: IAutoMovieResolvedBones,
    duration: number,
  ) => IAutoMovieBodyMomentum {
    const pose: (
      bones: IAutoMovieResolvedBones,
    ) => AutoMovieEngineKinematics.IPosedBody =
      AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(model);
    const between: (
      before: AutoMovieEngineKinematics.IPosedBody,
      after: AutoMovieEngineKinematics.IPosedBody,
      duration: number,
    ) => AutoMovieEngineKinematics.IMomentumMeasure =
      AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumBetween(model);
    return (
      before: IAutoMovieResolvedBones,
      after: IAutoMovieResolvedBones,
      duration: number,
    ): IAutoMovieBodyMomentum => {
      if (duration <= 0)
        throw new Error(
          `The momentum needs a positive interval, got ${duration}`,
        );
      return between(pose(before), pose(after), duration);
    };
  }

  /**
   * One model's parts and whole-body centre at the same posed instant.
   *
   * Both use the bones' common frame and the model's segment order. The caller
   * owns this reduction and must not combine it with a different model or
   * mutate it while its interval or tensor is being read.
   */
  export interface IPosedBody {
    /**
     * Rigid parts in model order, with SI masses, centres and inertia.
     */
    parts: readonly IAutoMovieCombinePhysicalMassProperties.IPart[];

    /**
     * Mass-weighted centre in the parts' common frame, metres.
     */
    centre: IAutoMovieVector3;
  }

  /**
   * Linear/angular momentum at a measurement instant; the two-pose entry
   * measures at its interval's middle.
   */
  export interface IMomentumMeasure {
    /**
     * Whole-body centre at the measurement instant, metres; the interval entry
     * uses the mean of its two endpoint centres.
     */
    centre: IAutoMovieVector3;

    /**
     * The centre's velocity at the measurement instant, metres per second; the
     * interval entry uses its endpoint chord.
     */
    velocity: IAutoMovieVector3;

    /**
     * Whole-body linear momentum in the common frame, kg m/s.
     */
    linear: IAutoMovieVector3;

    /**
     * Angular momentum about `centre`, kg m²/s.
     */
    angular: IAutoMovieVector3;
  }

  /**
   * A tensor's principal frame.
   */
  export interface IPrincipalMassFrame {
    /**
     * The principal moments in ascending order, in the tensor's unit.
     */
    moments: IAutoMovieVector3;

    /**
     * The rotation from the principal frame to the tensor's frame; its columns
     * are the moments' axes.
     */
    rotation: IAutoMovieQuaternion;
  }
  /**
   * Prepare to pose each segment and reduce its transformed centre in one ordered pass
   * through the mass model. The returned parts and centre serve interval
   * momentum and composite inertia without a second centre transform. Missing
   * bones retain parts' admission error. The result owns fresh posed records
   * and retains no bone map or reader.
   */
  export function prepareResolveAutoMovieMomentumPose(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (
    bones: IAutoMovieResolvedBones,
  ) => AutoMovieEngineKinematics.IPosedBody {
    const pose: readonly IMomentumPart[] = model.segments.map(
      prepareMomentumPart,
    );
    const mean: (
      read: (
        segment: IAutoMovieResolveCenterOfMass.ISegment,
        index: number,
      ) => IAutoMovieVector3,
    ) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMean(model);
    return (
      bones: IAutoMovieResolvedBones,
    ): AutoMovieEngineKinematics.IPosedBody => {
      const posed: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
      const centre: IAutoMovieVector3 = mean(
        (
          _segment: IAutoMovieResolveCenterOfMass.ISegment,
          at: number,
        ): IAutoMovieVector3 => {
          const part: IAutoMovieCombinePhysicalMassProperties.IPart =
            pose[at]!(bones);
          posed.push(part);
          return part.centerOfMass;
        },
      );
      return { parts: posed, centre };
    };
  }
  /**
   * Prepare to reduce the interval's momentum from two poses of the same model.
   *
   * Endpoint centres, per-part chords, shortest-arc angular differences,
   * midpoint frames and segment summation order match the bone-map entry.
   * The interval must be positive; callers supply this model's ordered posed
   * reductions in the same frame. The interval reciprocal serves every rate and
   * scalar orbital coordinates preserve each original product, cross difference
   * and segment addition. Scaling mutates only fresh vector results; neither
   * endpoint is changed or retained by the numeric momentum.
   *
   * States endpoint order, common frame, positive seconds, original arithmetic
   * and fresh-result ownership. The shared reduction uses central chord
   * velocities, shortest-arc angular differences and the sum of each part's
   * orbital and spin angular momentum about the whole-body midpoint centre. The
   * raw entry delegates to the same reduction as the optional prepared interval
   * reader without retaining a workspace. Preserves positive-interval
   * admission, model order, complete orbital/spin contributions and their
   * existing floating-point association. One O(S) segment pass plus
   * constant-size centre and linear-momentum output for S ordered parts; the
   * raw path prepares no cross-query cache. Both endpoints' already transformed
   * centres serve the centre and orbital terms; repeated-query quaternion work
   * is available only through an explicitly owned prepared reader. Borrows
   * endpoints for the synchronous reduction and returns fresh numeric momentum
   * records without holding a pose, model or handle.
   */
  export function prepareResolveAutoMovieMomentumBetween(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (
    before: AutoMovieEngineKinematics.IPosedBody,
    after: AutoMovieEngineKinematics.IPosedBody,
    duration: number,
  ) => AutoMovieEngineKinematics.IMomentumMeasure {
    return (
      before: AutoMovieEngineKinematics.IPosedBody,
      after: AutoMovieEngineKinematics.IPosedBody,
      duration: number,
    ): AutoMovieEngineKinematics.IMomentumMeasure => {
      if (duration <= 0)
      throw new Error(`The momentum needs a positive interval, got ${duration}`);
      const reciprocal: number = 1 / duration;
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        before.centre,
        after.centre,
      );
      centre.x *= 0.5;
      centre.y *= 0.5;
      centre.z *= 0.5;
      const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        after.centre,
        before.centre,
      );
      velocity.x *= reciprocal;
      velocity.y *= reciprocal;
      velocity.z *= reciprocal;

    // Orbital plus spin momentum of each segment at the interval's middle.
      let angularX: number = 0;
      let angularY: number = 0;
      let angularZ: number = 0;
      for (let i: number = 0; i < before.parts.length; i++) {
        const p0: IAutoMovieCombinePhysicalMassProperties.IPart = before.parts[i]!;
        const p1: IAutoMovieCombinePhysicalMassProperties.IPart = after.parts[i]!;

      // Retain mean-then-offset and chord-then-reciprocal association.
        const x: number = (p0.centerOfMass.x + p1.centerOfMass.x) * 0.5 - centre.x;
        const y: number = (p0.centerOfMass.y + p1.centerOfMass.y) * 0.5 - centre.y;
        const z: number = (p0.centerOfMass.z + p1.centerOfMass.z) * 0.5 - centre.z;
        const vx: number = (p1.centerOfMass.x - p0.centerOfMass.x) * reciprocal;
        const vy: number = (p1.centerOfMass.y - p0.centerOfMass.y) * reciprocal;
        const vz: number = (p1.centerOfMass.z - p0.centerOfMass.z) * reciprocal;
        const w: IAutoMovieVector3 =
        AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
          AutoMovieEngineQuaternion.multiply(
            p1.inertiaRotation,
            AutoMovieEngineQuaternion.inverse(p0.inertiaRotation),
          ),
        );
        w.x *= reciprocal;
        w.y *= reciprocal;
        w.z *= reciprocal;
        const middle: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
        p0.inertiaRotation,
        p1.inertiaRotation,
      )(0.5);
        const spin: IAutoMovieVector3 =
        AutoMovieEnginePhysicalInertiaTensor.prepareSpin(p0)(middle, w);

      // m ((middle - centre) cross velocity) + spin, followed by the same
      // left-to-right model-order addition as the vector accumulation.
        angularX += (y * vz - z * vy) * p0.mass + spin.x;
        angularY += (z * vx - x * vz) * p0.mass + spin.y;
        angularZ += (x * vy - y * vx) * p0.mass + spin.z;
      }
      return {
        centre,
        velocity,
        linear: AutoMovieEngineVector3.scale(velocity, model.mass),
        angular: { x: angularX, y: angularY, z: angularZ },
      };
    };
  }
  /**
   * Prepare a body's inertia tensor at a posed state.
   *
   * @param model The body's mass model.
   * @returns The reader of the posed bones: the symmetric tensor, kg m².
   * @throws {Error} When a segment's bone is not posed.
   */
  export function prepareResolveAutoMovieMomentumInertia(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (bones: IAutoMovieResolvedBones) => number[][] {
    const pose: (
      bones: IAutoMovieResolvedBones,
    ) => AutoMovieEngineKinematics.IPosedBody =
      AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumPose(model);
    const compute: ReturnType<
      typeof AutoMovieEnginePhysicalInertiaTensor.prepareCompute
    > = AutoMovieEnginePhysicalInertiaTensor.prepareCompute(model.segments);
    return (bones: IAutoMovieResolvedBones): number[][] => {
      const posed: AutoMovieEngineKinematics.IPosedBody = pose(bones);
      return compute(posed.parts, posed.centre);
    };
  }
  /**
   * Read the principal frame and moments of an inertia tensor.
   *
   * @param tensor A symmetric 3x3 tensor.
   * @returns Its principal frame.
   * @throws {Error} When every entry is zero.
   */
  export function resolveAutoMovieMomentumPrincipal(
    tensor: readonly (readonly number[])[],
  ): IAutoMoviePrincipalTensorFrame {
    return AutoMovieEnginePhysics.physicalPrincipalAxes(
      tensor.map((row: readonly number[]): number[] => [...row]),
    );
  }
  /**
   * Prepare an inertia tensor's product with an angular velocity.
   *
   * @param tensor A 3x3 tensor.
   * @returns The reader of the vector: the product.
   */
  export function prepareApplyAutoMovieMomentumTensor(
    tensor: readonly (readonly number[])[],
  ): (v: IAutoMovieVector3) => IAutoMovieVector3 {
    const x: readonly number[] = tensor[0]!;
    const y: readonly number[] = tensor[1]!;
    const z: readonly number[] = tensor[2]!;
    return (v: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: x[0]! * v.x + x[1]! * v.y + x[2]! * v.z,
      y: y[0]! * v.x + y[1]! * v.y + y[2]! * v.z,
      z: z[0]! * v.x + z[1]! * v.y + z[2]! * v.z,
    });
  }
  /**
   * Prepare each segment's contribution to whole-body momentum.
   *
   * @param model The body's mass model.
   * @returns The reader of the posed bones: the parts, in the bones' frame, in
   *   the model's segment order.
   * @throws {Error} When a segment's bone is not posed.
   */
  export function prepareResolveAutoMovieMomentumParts(
    model: IAutoMovieResolveCenterOfMass.IModel,
  ): (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieCombinePhysicalMassProperties.IPart[] {
    const pose: readonly IMomentumPart[] = model.segments.map(
      prepareMomentumPart,
    );
    return (
      bones: IAutoMovieResolvedBones,
    ): IAutoMovieCombinePhysicalMassProperties.IPart[] =>
      pose.map(
        (
          part: IMomentumPart,
        ): IAutoMovieCombinePhysicalMassProperties.IPart => part(bones),
      );
  }

  /** The `props` argument of `prepareImmobileAxisSwivels`. */
  export interface IImmobileAxisSwivelsProps {
    /**
     * The joint's clinical basis, admitted and normalized
     * (`normalizeJointAxes`).
     */
    basis: IAutoMovieJointAxes;

    /**
     * The rest frame lifting the joint's rest-relative angles to clinical ones;
     * omitted, they are clinical.
     */
    frame?: IAutoMovieRestFrame | undefined;

    /**
     * The joint's resolved range of motion; an axis with a `null` interval is
     * immobile at its clinical zero.
     */
    constraint: IAutoMovieJointConstraint | null;
  }
}

/*
 * The articulation and the root of a pose that gives none: read only.
 */
const REST_ROTATION: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.identity();

/*
 * The origin of a pose without a root: read only.
 */
const WORLD_ORIGIN: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0, 0);

/*
 * Prepare one bone's composer on its axes and rest frame; a basis that refuses
 * refuses that bone's own joints alone.
 */
function prepareJointComposer(
  axes: IAutoMovieJointAxes | undefined,
  frame: IAutoMovieRestFrame | undefined,
): IJointComposer {
  return refusedOnUse<IJointComposer>(
    axes,
    "jointToQuaternion axes",
    (): IJointComposer =>
      AutoMovieEngineKinematics.prepareJointToQuaternion(axes, frame),
    (refuse: () => never): IJointComposer => refuse,
  );
}

/*
 * Prepare one bone's reading on its axes, rest frame and domain; a basis that
 * refuses refuses that bone's own rotations alone.
 */
function prepareJointReader(
  axes: IAutoMovieJointAxes | undefined,
  frame: IAutoMovieRestFrame | undefined,
  domain: IAutoMovieJointRotationDomain | undefined,
): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  return refusedOnUse<
    (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles
  >(
    axes,
    "decomposeJointRotation axes",
    (): ((q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles) =>
      AutoMovieEngineKinematics.prepareDecomposeJointRotation(
        axes,
        frame,
        domain,
      ),
    (
      refuse: () => never,
    ): ((q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles) => refuse,
  );
}

/*
 * A preparation on a bone's axes, or where `normalizeJointAxes` refuses them,
 * the reader that throws that same refusal where it is used.
 */
function refusedOnUse<Prepared>(
  axes: IAutoMovieJointAxes | undefined,
  path: string,
  prepare: () => Prepared,
  refused: (refuse: () => never) => Prepared,
): Prepared {
  const issue: IAutoMovieJointAxesIssue | undefined =
    axes === undefined
      ? undefined
      : AutoMovieEngineKinematics.validateJointAxesBasis(axes, path)[0];
  return issue === undefined
    ? prepare()
    : refused((): never => {
        throw new Error(`${issue.path} ${issue.expected}`);
      });
}

/*
 * A bone's bone-local rotation of its clinical angles.
 */
type IJointComposer = AutoMovieEngineKinematicsJointRotation.IComposer;

/*
 * One retained bone's canonical index, parent row and output slot.
 */
interface IPoseLink {
  index: number;
  parent: number;
  output: number;
  resolve: ReturnType<typeof prepareResolvePoseBone>;
}

/*
 * One bone of a prepared rig with its own and its parent's index, -1 at a root.
 */
interface IRateLink {
  bone: AutoMovieHumanoidBone;
  index: number;
  parent: number;
}

/*
 * One bone's maps of a pose's codec.
 */
interface ICodecBone {
  rotation: IJointComposer;
  angles: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles;
  ball: boolean;
}

/*
 * One eye's four gaze channels, by their places among the gaze channels.
 */
interface IEyeChannels {
  /*
   * Turns the eye up.
   */
  up: number;

  /*
   * Turns the eye down.
   */
  down: number;

  /*
   * Turns the eye toward the nose.
   */
  in: number;

  /*
   * Turns the eye away from the nose.
   */
  out: number;
}

const GAZE_CHANNELS: readonly AutoMovieArkitChannel[] = [
  "eyeLookUpLeft",
  "eyeLookDownLeft",
  "eyeLookInLeft",
  "eyeLookOutLeft",
  "eyeLookUpRight",
  "eyeLookDownRight",
  "eyeLookInRight",
  "eyeLookOutRight",
];

const LEFT_EYE: IEyeChannels = { up: 0, down: 1, in: 2, out: 3 };

const RIGHT_EYE: IEyeChannels = { up: 4, down: 5, in: 6, out: 7 };

/*
 * A gaze preset with its factor of each gaze channel, at the channel's place;
 * absent for a channel it does not drive.
 */
interface IGazePreset {
  preset: AutoMovieExpressionPreset;
  factors: readonly (number | undefined)[];
}

const GAZE_PRESETS: readonly IGazePreset[] = (
  ["lookUp", "lookDown", "lookLeft", "lookRight"] as const
).map((preset): IGazePreset => {
  const factors: (number | undefined)[] = [];
  for (const [channel, factor] of AutoMovieEngineGazePresetChannels[preset])
    factors[GAZE_CHANNELS.indexOf(channel)] = factor;
  return { preset, factors };
});

/*
 * Add a turn to an authored angle, keeping `null` (at rest) for no turn.
 */
function addGazeTurn(angle: number | null, turn: number): number | null {
  return angle === null && turn === 0 ? null : (angle ?? 0) + turn;
}

/*
 * One eye's gaze turn in clinical degrees: flexion positive down, twist
 * positive toward the model's own left.
 */
interface IGazeTurn {
  bone: "leftEye" | "rightEye";
  flexion: number;
  twist: number;
}

/*
 * One axis's interval in the rig's degrees.
 */
interface ISwivelRange {
  axis: AutoMovieEngineSwivelJointReadings.Axis;
  rig: ReturnType<typeof AutoMovieEngineSwivelJointReadings.rig>;
}

/*
 * A prepared two-bone solve at one target.
 */
type IHingedArmSolve = <Branch = undefined>(
  props: AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps<Branch>,
) => IAutoMovieHingedArticulation | null;

/*
 * A joint's three angles as the swivel reads them (`AutoMovieEngineSwivelJointReadings.prepareOf`).
 */
type ISwivelReading = Record<
  AutoMovieEngineSwivelJointReadings.Axis,
  AutoMovieEngineSwivelJointReadings.IRead
>;

/*
 * Whether some swivel lies past the bound: the sinusoid's greatest value is
 * positive.
 */
function swivelViolated(bound: IAutoMovieSwivelArcs.ISinusoid): boolean {
  return bound.a + Math.hypot(bound.b, bound.c) > 0;
}

/*
 * /** Exponential soft IK in the radial coordinate: identity below L-s and L-s
 * exp(-(d-(L-s))/s) above it. For a hinge dividing the straight chain into
 * lengths a and b, the cosine rule gives L-d = k theta² + O(theta⁴), k =
 * ab/(2L) (pi/180)² in metres per degree squared. In that leading-order model
 * the inverse's radial rate at the band's start is 1/(2 sqrt(k s)) and falls
 * exponentially thereafter, giving s = 1/(4 k rate²), using the smallest hinge
 * curvature. This local model is not a global rate proof for the nonlinear,
 * range-constrained chain. The band is at most the chain's whole length; a
 * chain with no positive internal hinge has no full-extension fold to soften.
 * Link lengths are invariant under the pose; only the base's world place
 * follows it.
 */
function prepareSoftTarget(
  bones: readonly IDigitLink[],
  tip: number,
  rate: number,
): (
  posed: IAutoMovieResolvedBones,
) => (target: IAutoMovieVector3) => IAutoMovieVector3 {
  return (posed: IAutoMovieResolvedBones) => {
    const points: IAutoMovieVector3[] = bones.map(
      ({ bone, index }: IDigitLink): IAutoMovieVector3 => {
        const frame: IAutoMovieResolvedBone | undefined = posed[index];
        if (frame === undefined)
          throw new Error(`A digit fit cannot resolve ${bone}`);
        return frame.worldPosition;
      },
    );
    const links: number[] = points
      .slice(1)
      .map((point: IAutoMovieVector3, i: number): number =>
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(point, points[i]!),
        ),
      );
    links.push(tip);
    const reach: number = links.reduce(
      (sum: number, link: number): number => sum + link,
      0,
    );
    let left: number = 0;
    const curvatures: number[] = links
      .slice(0, -1)
      .map((link: number): number => {
        left += link;
        return ((left * (reach - left)) / (2 * reach)) * (Math.PI / 180) ** 2;
      })
      .filter((k: number): boolean => k > 0);
    if (curvatures.length === 0)
      return (target: IAutoMovieVector3): IAutoMovieVector3 => target;
    const width: number = Math.min(
      reach,
      1 / (4 * Math.min(...curvatures) * rate ** 2),
    );
    const origin: IAutoMovieVector3 = points[0]!;
    return (target: IAutoMovieVector3): IAutoMovieVector3 => {
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target,
        origin,
      );
      const distance: number = AutoMovieEngineVector3.length(delta);
      if (distance === 0 || distance <= reach - width) return target;
      const eased: number =
        reach - width * Math.exp(-(distance - (reach - width)) / width);
      return AutoMovieEngineVector3.add(
        origin,
        AutoMovieEngineVector3.scale(delta, eased / distance),
      );
    };
  };
}

/** Bind revolute coordinates to their own FK convention and effector chain. */
function prepareDigitAxes(
  input: AutoMovieEngineKinematics.IDigitFit,
  links: readonly IDigitLink[],
  variables: readonly IDigitVariable[],
  records: readonly (IAutoMovieBone | undefined)[],
  effector: number,
): readonly IDigitAxisReader[] | undefined {
  const ancestors: boolean[] = [];
  let current: number = effector;
  for (;;) {
    const bone: IAutoMovieBone | undefined = records[current];
    if (bone === undefined || ancestors[current] === true) return undefined;
    ancestors[current] = true;
    if (bone.parent === null) break;
    current = AutoMovieEngineBoneIndex[bone.parent];
  }
  const axes: Readonly<
    Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>
  > =
    input.rig?.jointAxes ??
    AutoMovieEngineKinematics.skeletonJointAxes(
      input.skeleton,
      input.jointAxes,
    );
  const readers: IDigitAxisReader[] = [];
  for (const link of links) {
    const { index, bone, from, to } = link;
    if (from === to) continue;
    if (ancestors[index] !== true) return undefined;
    const given: IAutoMovieJointAxes =
      axes[bone] ?? AutoMovieEngineDefaultJointAxes;
    if (
      AutoMovieEngineKinematics.validateJointAxesBasis(given, "digit axes")
        .length !== 0
    )
      return undefined;
    const basis: IAutoMovieJointAxes =
      AutoMovieEngineKinematics.normalizeJointAxes(given, "digit axes");
    const frame: IAutoMovieRestFrame | undefined = input.restFrames?.[bone];
    const compose: IJointComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        basis,
        frame,
      );
    const order: readonly IDigitVariable["axis"][] =
      basis.rotationOrder === "flexion-abduction-twist"
        ? DIGIT_AXES
        : basis.twistPlacement === "distal"
          ? ["abduction", "flexion", "twist"]
          : ["twist", "abduction", "flexion"];
    for (let i: number = from; i < to; ++i) {
      const { axis, range, link: slot } = variables[i]!;
      if (range !== null && range.min === range.max) return undefined;
      const direction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        basis[axis],
        frame?.[axis]?.sign ?? 1,
      );
      if (input.rig !== undefined) {
        // A supplied rig owns its affine frames. Match the zero and quarter
        // turn of this isolated coordinate before using the supplied mapping.
        const neutral: number = frame?.[axis]?.neutral ?? 0;
        const quarterTurn: number = neutral + 90;
        if (quarterTurn - neutral !== 90) return undefined;
        for (const angle of [neutral, quarterTurn]) {
          const probe: IAutoMovieJointPose = {
            bone,
            flexion: null,
            abduction: null,
            twist: null,
            [axis]: angle,
          };
          const expected: IAutoMovieQuaternion = compose(probe);
          const actual: IAutoMovieQuaternion = input.rig.joint(probe);
          if (
            actual.x !== expected.x ||
            actual.y !== expected.y ||
            actual.z !== expected.z ||
            actual.w !== expected.w
          )
            return undefined;
        }
      }
      const after: readonly IDigitVariable["axis"][] = order.slice(
        order.indexOf(axis) + 1,
      );
      const flexion: boolean = after.includes("flexion");
      const abduction: boolean = after.includes("abduction");
      const twist: boolean = after.includes("twist");
      // For R = parent · rest · prefix · R_axis · suffix, R·suffix⁻¹
      // carries the axis into world. R_axis fixes its own axis.
      readers.push(
        (
          joints: readonly IAutoMovieJointPose[],
          frames: IAutoMovieResolvedBones,
        ): AutoMovieEngineJacobian.IVariable => {
          const bone: IAutoMovieResolvedBone = frames[index]!;
          const rotation: IAutoMovieQuaternion =
            after.length === 0
              ? bone.worldRotation
              : AutoMovieEngineQuaternion.multiply(
                  bone.worldRotation,
                  AutoMovieEngineQuaternion.inverse(
                    compose({
                      flexion: flexion ? joints[slot]!.flexion : null,
                      abduction: abduction ? joints[slot]!.abduction : null,
                      twist: twist ? joints[slot]!.twist : null,
                    }),
                  ),
                );
          return {
            axis: AutoMovieEngineQuaternion.rotateVector(rotation, direction),
            origin: bone.worldPosition,
          };
        },
      );
    }
  }
  return readers;
}

/*
 * A joint of the digit, its variables' places and its effective constraint.
 */
interface IDigitLink {
  bone: AutoMovieHumanoidBone;
  index: number;

  /*
   * The place of its first variable.
   */
  from: number;

  /*
   * The place past its last variable.
   */
  to: number;

  constraint: IAutoMovieJointConstraint | null;
}

/*
 * A variable of the fit: one free axis of one joint, by its bone's index.
 */
interface IDigitVariable {
  index: number;
  link: number;
  axis: "flexion" | "abduction" | "twist";

  /*
   * The axis's range, clinical degrees; none when the joint has no constraint.
   */
  range: IAutoMovieAngleRange | null;
}

/*
 * A private effector reading, world metres and a world normal.
 */
interface IDigitFrame {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

/** One fixed coordinate's current world axis and origin. */
type IDigitAxisReader = (
  joints: readonly IAutoMovieJointPose[],
  frames: IAutoMovieResolvedBones,
) => AutoMovieEngineJacobian.IVariable;

/*
 * The clinical axes of a joint, in the order variables are read.
 */
const DIGIT_AXES: readonly ["flexion", "abduction", "twist"] = [
  "flexion",
  "abduction",
  "twist",
];

/*
 * The three local degree coordinates, independent of a humanoid bone name.
 */
type ArticulatedRotation = Pick<
  IAutoMovieJointPose,
  "flexion" | "abduction" | "twist"
>;

/*
 * One admitted owned link in parent-first order.
 */
interface IPreparedArticulation<Bone extends string> {
  bone: Bone;
  parent: Bone | null;
  rest: IAutoMovieTransform;
  joint: IArticulatedJoint;
}

/*
 * An admitted joint: axes normalized, limits and couplings copied.
 */
type IArticulatedJoint =
  | { type: "fixed" }
  | {
      type: "revolute" | "continuous" | "prismatic";
      axis: IAutoMovieVector3;
      limit: IAutoMovieAngleRange | null;
      coupling: IAutoMovieJointCoupling | null;
      interlock: IAutoMovieJointInterlock | null;
    }
  | {
      type: "spherical";
      axes: IAutoMovieJointAxes;
      limit: IAutoMovieJointLimitRotation;
      locked: readonly ("flexion" | "abduction" | "twist")[];
    };

/*
 * The local motion a joint adds after its rest: a translation and a rotation,
 * both in the link's rest frame.
 */
interface IArticulatedMotion {
  translation: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

const STILL_JOINT: IArticulatedMotion = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function isScalarJoint(joint: IArticulatedJoint | undefined): boolean {
  return (
    joint !== undefined &&
    (joint.type === "revolute" ||
      joint.type === "continuous" ||
      joint.type === "prismatic")
  );
}

/*
 * Copy and admit a declared joint: unit axes, ordered ranges, coupling tables
 * with strictly increasing leaders and, when reversible, an invertible map.
 */
function prepareArticulatedJoint(
  joint: IAutoMovieJoint,
  label: string,
): IArticulatedJoint {
  if (joint.type === "fixed") return { type: "fixed" };
  if (joint.type === "spherical")
    return {
      type: "spherical",
      axes: normalizeClinicalJointAxes(
        {
          flexion: { ...joint.axes.flexion },
          abduction: { ...joint.axes.abduction },
          twist: { ...joint.axes.twist },
          ...(joint.axes.twistPlacement === undefined
            ? {}
            : { twistPlacement: joint.axes.twistPlacement }),
          ...(joint.axes.rotationOrder === undefined
            ? {}
            : { rotationOrder: joint.axes.rotationOrder }),
        },
        `${label}.axes`,
        RangeError,
      ),
      limit: rotationLimit(joint.limit),
      locked: [...(joint.locked ?? [])],
    };
  const length: number = AutoMovieEngineVector3.length(joint.axis);
  if (length === 0)
    throw new RangeError(`Articulated ${label} needs a nonzero axis`);
  const coupling: IAutoMovieJointCoupling | null =
    joint.coupling === undefined ? null : copyCoupling(joint.coupling, label);
  return {
    type: joint.type,
    axis: AutoMovieEngineVector3.scale(joint.axis, 1 / length),
    limit: joint.type === "continuous" ? null : articulatedRange(joint.limit),
    coupling,
    interlock:
      joint.interlock === undefined
        ? null
        : {
            by: joint.interlock.by,
            free: { type: "range", ...articulatedRange(joint.interlock.free) },
          },
  };
}

function rotationLimit(
  limit: IAutoMovieJointLimitRotation,
): IAutoMovieJointLimitRotation {
  if (limit.type === "free") return { type: "free" };
  if (limit.type === "cone") {
    if (limit.swing < 0 || limit.swing > 180)
      throw new RangeError("A cone limit's swing lies in [0, 180] degrees");
    const twist: IAutoMovieAngleRange = articulatedRange({
      type: "range",
      ...limit.twist,
    })!;
    return { type: "cone", swing: limit.swing, twist };
  }
  if (limit.type === "swing-twist")
    return {
      type: "swing-twist",
      limit: {
        twist: articulatedRange({ type: "range", ...limit.limit.twist })!,
        ...(limit.limit.reach === undefined
          ? {}
          : { reach: limit.limit.reach }),
      },
    };
  const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
  return {
    type: "clinical",
    constraint: {
      ...c,
      flexion:
        c.flexion === null
          ? null
          : articulatedRange({ type: "range", ...c.flexion }),
      abduction:
        c.abduction === null
          ? null
          : articulatedRange({ type: "range", ...c.abduction }),
      twist:
        c.twist === null
          ? null
          : articulatedRange({ type: "range", ...c.twist }),
    },
  };
}

function copyCoupling(
  coupling: IAutoMovieJointCoupling,
  label: string,
): IAutoMovieJointCoupling {
  if (coupling.type === "ratio") {
    if (coupling.reversible === true && coupling.ratio === 0)
      throw new RangeError(`Articulated ${label} reverses a zero ratio`);
    return { ...coupling };
  }
  if (coupling.type === "crankSlider") {
    if (coupling.crank <= 0)
      throw new RangeError(`Articulated ${label} needs a positive crank`);
    if (coupling.rod <= coupling.crank + Math.abs(coupling.offset ?? 0))
      throw new RangeError(
        `Articulated ${label} needs a rod longer than its crank and offset`,
      );
    return { ...coupling };
  }
  if (coupling.points.length < 2)
    throw new RangeError(`Articulated ${label} needs two table points`);
  for (let i: number = 1; i < coupling.points.length; i++) {
    if (coupling.points[i]!.leader <= coupling.points[i - 1]!.leader)
      throw new RangeError(`Articulated ${label} table leaders must increase`);
    if (coupling.reversible === true) {
      const rising: boolean =
        coupling.points[1]!.follower > coupling.points[0]!.follower;
      const step: number =
        coupling.points[i]!.follower - coupling.points[i - 1]!.follower;
      if (step === 0 || step > 0 !== rising)
        throw new RangeError(
          `Articulated ${label} reverses a table that is not strictly monotone`,
        );
    }
  }
  return {
    ...coupling,
    points: coupling.points.map(
      (
        point: IAutoMovieJointCoupling.IPoint,
      ): IAutoMovieJointCoupling.IPoint => ({
        ...point,
      }),
    ),
  };
}

/*
 * The one-axis joints' places in an order where every leader precedes its
 * followers; ties keep parent-first order. A leader must be a one-axis joint of the rig,
 * and a cycle of couplings is refused.
 */
function couplingOrder<Bone extends string>(
  ordered: readonly IPreparedArticulation<Bone>[],
  slots: ReadonlyMap<Bone, number>,
): { resolution: number[]; leaders: number[] } {
  const resolution: number[] = [];
  const leaders: number[] = [];
  const state: ("visiting" | "done")[] = [];
  function visit(at: number): void {
    const node: IPreparedArticulation<Bone> = ordered[at]!;
    const mark: "visiting" | "done" | undefined = state[at];
    if (mark === "done") return;
    if (mark === "visiting")
      throw new RangeError(`Articulated coupling cycle at ${node.bone}`);
    state[at] = "visiting";
    if (node.joint.type !== "fixed" && node.joint.type !== "spherical") {
      const coupling: IAutoMovieJointCoupling | null = node.joint.coupling;
      if (coupling !== null) {
        const leader: number = slots.get(coupling.leader as Bone) ?? -1;
        if (!isScalarJoint(ordered[leader]?.joint))
          throw new RangeError(
            `Articulated ${node.bone} follows ${coupling.leader}, no one-axis joint`,
          );
        visit(leader);
        leaders[at] = leader;
      }
      resolution.push(at);
    }
    state[at] = "done";
  }
  for (let at: number = 0; at < ordered.length; at++) visit(at);
  return { resolution, leaders };
}

/*
 * One one-axis joint of a prepared rig, its leader's and its holder's places,
 * and its coupling's two readings.
 */
interface ITravelJoint {
  at: number;
  limit: IAutoMovieAngleRange | null;

  /*
   * How it follows its leader; null for a joint that leads itself.
   */
  coupling: ITravelCoupling | null;

  /*
   * What holds it; null for a joint nothing interlocks.
   */
  interlock: ITravelInterlock | null;
}

/*
 * A coupling by its leader's place.
 */
interface ITravelCoupling {
  leader: number;
  apply: (leader: number) => number;

  /*
   * The leader's value from the follower's; null for a one-way coupling.
   */
  invert: ((follower: number) => number) | null;
}

/*
 * An interlock by its holder's place.
 */
interface ITravelInterlock {
  at: number;
  by: string;
  free: IAutoMovieAngleRange;
}

/*
 * Every one-axis joint's value from the travels given, by place, and their
 * places in the order the caller gave them.
 */
type ITravels = (
  travels: readonly (number | undefined)[],
  order: readonly number[],
) => (number | undefined)[];

/*
 * Prepare every one-axis joint's value: given travels first, reversible followers
 * turned into their leaders' values in the order the caller gave them, then
 * couplings in dependency order, and every value checked against its limit. A
 * follower named without a reversible coupling, or a leader given and derived
 * differently, is refused.
 */
function prepareResolveTravels<Bone extends string>(
  resolution: readonly number[],
  ordered: readonly IPreparedArticulation<Bone>[],
  names: readonly Bone[],
  leaders: readonly number[],
  holders: readonly number[],
): ITravels {
  const joints: readonly ITravelJoint[] = resolution.flatMap(
    (at: number): ITravelJoint[] => {
      const joint: IArticulatedJoint = ordered[at]!.joint;
      if (joint.type === "fixed" || joint.type === "spherical") return [];
      return [
        {
          at,
          limit: joint.limit,
          coupling:
            joint.coupling === null
              ? null
              : {
                  leader: leaders[at]!,
                  apply: prepareApplyCoupling(joint.coupling),
                  invert:
                    joint.coupling.reversible === true
                      ? prepareInvertCoupling(joint.coupling)
                      : null,
                },
          interlock:
            joint.interlock === null
              ? null
              : {
                  at: holders[at]!,
                  by: joint.interlock.by,
                  free: joint.interlock.free,
                },
        },
      ];
    },
  );
  const placed: (ITravelJoint | undefined)[] = [];
  for (const joint of joints) placed[joint.at] = joint;
  return (
    travels: readonly (number | undefined)[],
    order: readonly number[],
  ): (number | undefined)[] => {
    const given: (number | undefined)[] = [...travels];
    for (const at of order) {
      const coupling: ITravelCoupling | null = placed[at]!.coupling;
      if (coupling === null) continue;
      if (coupling.invert === null)
        throw new RangeError(
          `Articulated ${names[at]} is coupled and cannot be set directly`,
        );
      const derived: number = coupling.invert(travels[at]!);
      const known: number | undefined = given[coupling.leader];
      if (
        known !== undefined &&
        known !== derived &&
        travels[coupling.leader] !== undefined
      )
        throw new RangeError(
          `Articulated ${names[at]} and its leader ${names[coupling.leader]} conflict`,
        );
      given[coupling.leader] = derived;
    }
    const values: (number | undefined)[] = [];
    for (const { at, limit, coupling } of joints) {
      const value: number =
        coupling === null
          ? (given[at] ?? 0)
          : coupling.apply(values[coupling.leader]!);
      if (limit !== null && (value < limit.min || value > limit.max))
        throw new RangeError(
          `Articulated ${names[at]} value ${value} violates its declared range`,
        );
      values[at] = value;
    }
    // An interlocked joint moves only while its holder lies in its free range.
    for (const { at, interlock } of joints) {
      if (interlock === null || values[at] === 0) continue;
      const held: number = values[interlock.at] ?? 0;
      if (held < interlock.free.min || held > interlock.free.max)
        throw new RangeError(
          `Articulated ${names[at]} is locked: ${interlock.by} at ${held} lies outside its free range`,
        );
    }
    return values;
  };
}

/*
 * Prepare a follower's value from its leader's: the ratio with its offset, or the
 * table's linear interpolation, holding the end points beyond the table.
 */
function prepareApplyCoupling(
  coupling: IAutoMovieJointCoupling,
): (leader: number) => number {
  if (coupling.type === "ratio") {
    const offset: number = coupling.offset ?? 0;
    return (leader: number): number => coupling.ratio * leader + offset;
  }
  if (coupling.type === "crankSlider") {
    const travel: (turn: number) => number = prepareCrankSliderTravel(
      coupling.crank,
      coupling.rod,
      coupling.offset ?? 0,
    );
    const dead: number = coupling.dead ?? 0;
    return (leader: number): number =>
      travel((leader - dead) * AutoMovieEngineQuaternion.DEG2RAD);
  }
  return prepareInterpolateCoupling(
    coupling.points.map(
      (p: IAutoMovieJointCoupling.IPoint): number => p.leader,
    ),
    coupling.points.map(
      (p: IAutoMovieJointCoupling.IPoint): number => p.follower,
    ),
  );
}

/*
 * A crank-slider's slider, metres from its farthest place, with the crank
 * turned `turn` radians past its dead centre; r is the crank's throw, l the
 * rod's length and e the slider line's offset from the crank's axis.
 *
 * The slider's pin lies where the rod reaches the slider's line from the
 * crank pin, so with the crank at φ from that line it sits at
 * `x(φ) = r cos φ + sqrt(l² − (r sin φ − e)²)` (MuJoCo da8449a,
 * `model/slider_crank/slider_crank.xml`, Apache-2.0, closes this loop by its
 * equality constraint). It is farthest, `sqrt((l + r)² − e²)`, where crank and
 * rod are collinear, at φ0 = asin(e / (l + r)), the dead centre.
 */
function prepareCrankSliderTravel(
  r: number,
  l: number,
  e: number,
): (turn: number) => number {
  const dead: number = Math.asin(e / (l + r));
  const far: number = Math.sqrt((l + r) * (l + r) - e * e);
  return (turn: number): number => {
    const phi: number = turn + dead;
    const lift: number = r * Math.sin(phi) - e;
    return r * Math.cos(phi) + Math.sqrt(l * l - lift * lift) - far;
  };
}

/*
 * A crank-slider's crank, radians past its dead centre, from its slider, on
 * the half turn from the farthest place to the nearest. The crank pin is where
 * the crank's circle about the axis meets the rod's circle about the slider's
 * pin S = (x, e): with d = |S| and α its angle,
 * cos(φ − α) = (r² + d² − l²) / (2 r d), and that half turn takes φ − α in
 * [0, π].
 */
function prepareCrankSliderTurn(
  r: number,
  l: number,
  e: number,
): (slider: number) => number {
  const far: number = Math.sqrt((l + r) * (l + r) - e * e);
  const near: number = Math.sqrt((l - r) * (l - r) - e * e) - far;
  const dead: number = Math.asin(e / (l + r));
  return (slider: number): number => {
    const x: number = slider + far;
    const d: number = Math.hypot(x, e);
    const cosine: number = (r * r + d * d - l * l) / (2 * r * d);
    // The rod constraint selects one root, as in MuJoCo da8449a's
    // engine_core_smooth.c slider-crank transmission. The positive root keeps
    // the pin ahead of the axis. Its distance d also fits the reflected pin.
    // Allow a few units of roundoff at the dead centres' cosine of ±1.
    if (x <= 0 || Math.abs(cosine) - 1 > 8 * Number.EPSILON)
      throw new RangeError(
        `Crank-slider value ${slider} lies outside its stroke [${near}, 0]`,
      );
    return (
      Math.atan2(e, x) + Math.acos(Math.min(1, Math.max(-1, cosine))) - dead
    );
  };
}

/*
 * Prepare the leader's value from a reversible follower's: the inverse ratio, or
 * the table read backward along its strictly monotone outputs.
 */
function prepareInvertCoupling(
  coupling: IAutoMovieJointCoupling,
): (follower: number) => number {
  if (coupling.type === "ratio") {
    const offset: number = coupling.offset ?? 0;
    return (follower: number): number => (follower - offset) / coupling.ratio;
  }
  if (coupling.type === "crankSlider") {
    const turn: (slider: number) => number = prepareCrankSliderTurn(
      coupling.crank,
      coupling.rod,
      coupling.offset ?? 0,
    );
    const dead: number = coupling.dead ?? 0;
    return (follower: number): number =>
      turn(follower) / AutoMovieEngineQuaternion.DEG2RAD + dead;
  }
  const leaders: number[] = coupling.points.map(
    (p: IAutoMovieJointCoupling.IPoint): number => p.leader,
  );
  const followers: number[] = coupling.points.map(
    (p: IAutoMovieJointCoupling.IPoint): number => p.follower,
  );
  // A decreasing table reads as an increasing one with both columns reversed.
  return followers[0]! < followers[followers.length - 1]!
    ? prepareInterpolateCoupling(followers, leaders)
    : prepareInterpolateCoupling(
        [...followers].reverse(),
        [...leaders].reverse(),
      );
}

/*
 * Prepare piecewise-linear interpolation over strictly increasing abscissae,
 * holding the first and last ordinates outside them.
 */
function prepareInterpolateCoupling(
  xs: readonly number[],
  ys: readonly number[],
): (x: number) => number {
  const last: number = xs.length - 1;
  return (x: number): number => {
    if (x <= xs[0]!) return ys[0]!;
    if (x >= xs[last]!) return ys[last]!;
    let i: number = 1;
    while (xs[i]! < x) i++;
    const u: number = (x - xs[i - 1]!) / (xs[i]! - xs[i - 1]!);
    return ys[i - 1]! + (ys[i]! - ys[i - 1]!) * u;
  };
}

/*
 * A link's joint motion from its inputs.
 */
type IArticulatedMove = (
  rotation: ArticulatedRotation | undefined,
  travel: number | undefined,
) => IArticulatedMotion;

/*
 * Prepare a link's joint motion from its inputs, after checking a spherical
 * joint's limit and locks.
 */
function prepareArticulatedMotion<Bone extends string>(
  node: IPreparedArticulation<Bone>,
): IArticulatedMove {
  const joint: IArticulatedJoint = node.joint;
  if (joint.type === "fixed") return (): IArticulatedMotion => STILL_JOINT;
  if (joint.type === "spherical") {
    const compose: IJointComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        joint.axes,
      );
    const admit: (
      angles: ArticulatedRotation,
      turn: IAutoMovieQuaternion,
    ) => void = prepareAdmitArticulatedRotation(
      node.bone,
      joint.limit,
      joint.axes,
    );
    return (rotation: ArticulatedRotation | undefined): IArticulatedMotion => {
      const angles: ArticulatedRotation =
      rotation === undefined
        ? { flexion: null, abduction: null, twist: null }
        : {
            flexion: rotation.flexion,
            abduction: rotation.abduction,
            twist: rotation.twist,
          };
      for (const axis of joint.locked)
      if ((angles[axis] ?? 0) !== 0)
        throw new RangeError(`Articulated ${node.bone}.${axis} is locked`);
      const turn: IAutoMovieQuaternion = compose(angles);
      admit(angles, turn);
      return { translation: STILL_JOINT.translation, rotation: turn };
    };
  }
  if (joint.type === "prismatic")
    return (
      _rotation: ArticulatedRotation | undefined,
      travel: number | undefined,
    ): IArticulatedMotion => ({
      translation: AutoMovieEngineVector3.scale(joint.axis, travel ?? 0),
      rotation: STILL_JOINT.rotation,
    });
  const turned: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(joint.axis);
  return (
    _rotation: ArticulatedRotation | undefined,
    travel: number | undefined,
  ): IArticulatedMotion => ({
    translation: STILL_JOINT.translation,
    rotation: turned(travel ?? 0),
  });
}

/*
 * A spherical joint's limit. Clinical: each box holds its axis (a null box
 * makes the axis immobile) and, when declared, the combined swing cap
 * 2·acos(cos(f/2)·cos(a/2)). Cone and swing-twist: the swing-twist
 * decomposition about the joint's twist axis (Dobrowolski 2015), the swing
 * angle within the cone or reach and the twist within its interval.
 */
function prepareAdmitArticulatedRotation(
  bone: string,
  limit: IAutoMovieJointLimitRotation,
  axes: IAutoMovieJointAxes,
): (angles: ArticulatedRotation, turn: IAutoMovieQuaternion) => void {
  if (limit.type === "free") return (): void => {};
  if (limit.type === "clinical") {
    const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
    return (angles: ArticulatedRotation): void => {
      for (const axis of ["flexion", "abduction", "twist"] as const) {
        const value: number = angles[axis] ?? 0;
        const allowed: IAutoMovieAngleRange | null = c[axis];
        if (
        allowed === null
          ? value !== 0
          : value < allowed.min || value > allowed.max
      )
        throw new RangeError(
          `Articulated ${bone}.${axis} violates its declared range`,
        );
      }
      if (c.swingDeg !== undefined && c.swingDeg !== null) {
        const half: number = Math.PI / 360;
        const swing: number =
        (2 *
          Math.acos(
            Math.min(
              1,
              Math.cos((angles.flexion ?? 0) * half) *
                Math.cos((angles.abduction ?? 0) * half),
            ),
          ) *
          180) /
        Math.PI;
        if (swing > c.swingDeg)
        throw new RangeError(`Articulated ${bone} swings past its cap`);
      }
    };
  }
  const read: (q: IAutoMovieQuaternion) => ISwingTwistAngles =
    prepareAdmitSwingTwist(axes.twist);
  const reach: number =
    limit.type === "cone" ? limit.swing : (limit.limit.reach ?? 180);
  const interval: IAutoMovieAngleRange =
    limit.type === "cone" ? limit.twist : limit.limit.twist;
  return (_angles: ArticulatedRotation, turn: IAutoMovieQuaternion): void => {
    const { swing, twist }: ISwingTwistAngles = read(turn);
    if (swing > reach)
      throw new RangeError(`Articulated ${bone} swings past its limit`);
    if (twist < interval.min || twist > interval.max)
      throw new RangeError(`Articulated ${bone} twists past its limit`);
  };
}

/*
 * A rotation's swing and twist, degrees.
 */
interface ISwingTwistAngles {
  swing: number;
  twist: number;
}

/*
 * Prepare the swing and twist angles, degrees, of a rotation about a unit twist
 * axis: the twist is the rotation's projection onto the axis, the swing what
 * remains.
 */
function prepareAdmitSwingTwist(
  axis: IAutoMovieVector3,
): (q: IAutoMovieQuaternion) => ISwingTwistAngles {
  return (q: IAutoMovieQuaternion): ISwingTwistAngles => {
    const along: number = q.x * axis.x + q.y * axis.y + q.z * axis.z;
    const norm: number = Math.hypot(along, q.w);
    if (norm === 0) return { swing: 180, twist: 0 };
    const tw: number = q.w / norm;
    const ta: number = along / norm;
  // The swing's scalar part is the scalar part of q · twist⁻¹.
    const swingW: number = q.w * tw + along * ta;
    let twist: number = (2 * Math.atan2(ta, tw) * 180) / Math.PI;
    if (twist > 180) twist -= 360;
    if (twist <= -180) twist += 360;
    return {
      swing: (2 * Math.acos(Math.min(1, Math.abs(swingW))) * 180) / Math.PI,
      twist,
    };
  };
}

/*
 * Admit source or composed rigid data before normalizing its nonzero
 * quaternion.
 */
function admitRigidTransform(raw: IAutoMovieTransform): IAutoMovieTransform {
  const point: IAutoMovieTransform["translation"] = raw.translation;
  const turn: IAutoMovieQuaternion = raw.rotation;
  const translation: IAutoMovieTransform["translation"] = {
    x: point.x,
    y: point.y,
    z: point.z,
  };
  const rotation: IAutoMovieQuaternion = {
    x: turn.x,
    y: turn.y,
    z: turn.z,
    w: turn.w,
  };
  for (const axis of ["x", "y", "z"] as const)
    if (raw.scale[axis] !== 1)
      throw new RangeError("Articulated transforms need unit scale");
  if (
    Math.max(
      Math.abs(rotation.x),
      Math.abs(rotation.y),
      Math.abs(rotation.z),
      Math.abs(rotation.w),
    ) === 0
  )
    throw new RangeError("Articulated rotations need a nonzero quaternion");
  return {
    translation,
    rotation: AutoMovieEngineQuaternion.normalize(rotation),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * Copy an ordered interval; either end may be infinite.
 */
function articulatedRange(
  raw: IAutoMovieJointLimitRange,
): IAutoMovieAngleRange {
  if (raw.min > raw.max)
    throw new RangeError("Articulated limits need ordered endpoints");
  return { min: raw.min, max: raw.max };
}

/*
 * A joint whose three clinical angles are all known numbers.
 */
interface IAutoMovieClinicalJoint extends IAutoMovieResolvedJointAngles {
  bone: AutoMovieHumanoidBone;
}

interface IReachPoseScoreResult {
  overshoot: number;
  deviation: number;
}

/*
 * The empty table returned when neither the bones nor the host declare axes.
 */
const NO_JOINT_AXES: Partial<
  Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
> = {};

function acosDeg(x: number): number {
  return (Math.acos(Math.min(1, Math.max(-1, x))) * 180) / Math.PI;
}

function validateSegmentLength(label: "upper" | "lower", value: number): void {
  if (value <= 0)
    throw new Error(
      `two-bone IK ${label} length must be > 0, but was ${value}`,
    );
}

function validateReachDistance(distance: number): void {
  if (distance < 0)
    throw new Error(
      `two-bone IK distance must be non-negative, but was ${distance}`,
    );
}

/*
 * How far either side of a twist breakpoint a candidate stands, degrees: far
 * above the rounding of the closed form at a swivel, far below the swivel's
 * resolution (`hingedArmSwivel.RESOLUTION`), so the side of the breakpoint is
 * decided and the place is the breakpoint's.
 */
const NEAREST_SWIVEL_APART: number = 1e-6;

/*
 * Sine of the angle below which a hinge counts as parallel to the segment it
 * drives. It is the same `1e-6` the engine's other degeneracy guards use for a
 * length, asked of an angle. A hinge merely close to parallel still bends the
 * arm, weakly, so it is not refused.
 */
const PARALLEL_SINE: number = 1e-6;

function axisText(axis: IAutoMovieVector3): string {
  return `${trimNumber(axis.x)}, ${trimNumber(axis.y)}, ${trimNumber(axis.z)}`;
}

/*
 * Six significant digits, trailing zeros dropped: a readable, stable number.
 */
function trimNumber(value: number): string {
  return String(Number(value.toPrecision(6)));
}

/*
 * The sweep's swivel step, degrees (`AutoMovieEngineHingedArmSwivel.STEP`).
 */
/*
 * Golden-section passes per refinement (`AutoMovieEngineHingedArmSwivel.REFINEMENTS`).
 */
/*
 * Bisections of a legality edge on a placed pole's walk (`IProps.placed`): a 3
 * degree step halved twenty times, a swivel within three millionths of a degree
 * of the edge.
 */
const SWIVEL_EDGE_BISECTIONS: number = 20;

/*
 * A legal candidate a placed pole's walk reached and its distance from the
 * pole, degrees (`AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsHingedArmArticulationProps.placed`).
 */
interface IPlacedEdge {
  /*
   * The candidate at the pole or at the legality edge nearest it.
   */
  candidate: IHingedArmScored;

  /*
   * Degrees from the pole's swivel, 0 at the pole.
   */
  distance: number;
}

interface IHingedArmArticulationSweepResult {
  chosen: IHingedArmScored | null;
  skipped: boolean;
}

interface IHingedArmArticulationOpening {
  candidate: IHingedArmScored | null;
  skipped: boolean;
}

interface IHingedArmArticulationPruned {
  chosen: IHingedArmScored | null;
  skipped: boolean;
}

/*
 * Accumulate a signed dot; only original residuals also demand the absolute
 * denominator.
 */
function rowDot(
  scratch: Float64Array,
  row: readonly number[],
  values: readonly number[],
  constant: number,
  magnitude: boolean = true,
): void {
  scratch.fill(0);
  scratch[0] = constant;
  if (magnitude) scratch[2] = Math.abs(constant);
  for (let column: number = 0; column < row.length; ++column) {
    AutoMovieEngineMath.addQuadraticProduct(
      scratch,
      0,
      row[column]!,
      values[column]!,
    );
    if (magnitude)
      AutoMovieEngineMath.addQuadraticProduct(
        scratch,
        1,
        Math.abs(row[column]!),
        Math.abs(values[column]!),
      );
  }
}

/*
 * Whether a value computed from typed finite input left binary64's range. The
 * solver reports such a result as unrepresentable rather than return it.
 */
function resolvedRateOverflow(value: number): boolean {
  return Math.abs(value) === Infinity;
}

/*
 * The finest bracket the search closes to, about 1e-12 of the segment, for a
 * segment so long in degrees that the tolerance's share is finer still.
 */
const CONE_HALVINGS: number = 40;

/*
 * Hips + both legs (the locomotion / stance region).
 */
const LOWER_BODY: readonly [
  "hips",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftToes",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
] = [
  "hips",
  "leftUpperLeg",
  "leftLowerLeg",
  "leftFoot",
  "leftToes",
  "rightUpperLeg",
  "rightLowerLeg",
  "rightFoot",
  "rightToes",
] as const satisfies readonly AutoMovieHumanoidBone[];

/*
 * Spine/chest + both arms + every finger (the gesture / reach region).
 */
const UPPER_BODY: readonly [
  "spine",
  "chest",
  "upperChest",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightShoulder",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftThumbMetacarpal",
  "leftThumbProximal",
  "leftThumbDistal",
  "leftIndexProximal",
  "leftIndexIntermediate",
  "leftIndexDistal",
  "leftMiddleProximal",
  "leftMiddleIntermediate",
  "leftMiddleDistal",
  "leftRingProximal",
  "leftRingIntermediate",
  "leftRingDistal",
  "leftLittleProximal",
  "leftLittleIntermediate",
  "leftLittleDistal",
  "rightThumbMetacarpal",
  "rightThumbProximal",
  "rightThumbDistal",
  "rightIndexProximal",
  "rightIndexIntermediate",
  "rightIndexDistal",
  "rightMiddleProximal",
  "rightMiddleIntermediate",
  "rightMiddleDistal",
  "rightRingProximal",
  "rightRingIntermediate",
  "rightRingDistal",
  "rightLittleProximal",
  "rightLittleIntermediate",
  "rightLittleDistal",
] = [
  "spine",
  "chest",
  "upperChest",
  "leftShoulder",
  "leftUpperArm",
  "leftLowerArm",
  "leftHand",
  "rightShoulder",
  "rightUpperArm",
  "rightLowerArm",
  "rightHand",
  "leftThumbMetacarpal",
  "leftThumbProximal",
  "leftThumbDistal",
  "leftIndexProximal",
  "leftIndexIntermediate",
  "leftIndexDistal",
  "leftMiddleProximal",
  "leftMiddleIntermediate",
  "leftMiddleDistal",
  "leftRingProximal",
  "leftRingIntermediate",
  "leftRingDistal",
  "leftLittleProximal",
  "leftLittleIntermediate",
  "leftLittleDistal",
  "rightThumbMetacarpal",
  "rightThumbProximal",
  "rightThumbDistal",
  "rightIndexProximal",
  "rightIndexIntermediate",
  "rightIndexDistal",
  "rightMiddleProximal",
  "rightMiddleIntermediate",
  "rightMiddleDistal",
  "rightRingProximal",
  "rightRingIntermediate",
  "rightRingDistal",
  "rightLittleProximal",
  "rightLittleIntermediate",
  "rightLittleDistal",
] as const satisfies readonly AutoMovieHumanoidBone[];

/*
 * Neck/head + eyes + jaw (the look-at region).
 */
const HEAD_BONES: readonly ["neck", "head", "leftEye", "rightEye", "jaw"] = [
  "neck",
  "head",
  "leftEye",
  "rightEye",
  "jaw",
] as const satisfies readonly AutoMovieHumanoidBone[];

/*
 * The body region a verb drives by default, when an action sets none.
 */
const REGION_BY_VERB: Partial<
  Record<IAutoMovieActionCall["verb"], AutoMovieBodyRegion>
> = {
  locomote: "fullBody",
  gesture: "upperBody",
  reach: "upperBody",
  lookAt: "head",
  emote: "face",
};

/*
 * Per-kind gesture defaults, matching what gestureMotion actually
 * authors: `nod`/`shake` drive only head joints, and the whole-body kinds
 * (trunk+legs, or the jump's ballistic root) span regions, so the generic
 * `upperBody` verb default would silently strip their content in
 * `maskMotionToRegion`. Kinds absent here (the arm gestures: wave, celebrate,
 * throw, point, strike, whose spine/arm joints all live in `upperBody`) fall
 * through to the verb default.
 */
const REGION_BY_GESTURE: Partial<
  Record<AutoMovieGestureKind, AutoMovieBodyRegion>
> = {
  nod: "head",
  shake: "head",
  bow: "fullBody",
  crouch: "fullBody",
  kick: "fullBody",
  stagger: "fullBody",
  jump: "fullBody",
  draw: "fullBody",
};

/*
 * The +Y axis the foot's plan turns about.
 */
const BODY_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

interface IMeasureHumanoidBodyRunHead {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface IMeasureHumanoidBodyRunChest {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface IMeasureHumanoidBodyRunRear {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface IMeasureHumanoidBodyRunToes {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

/*
 * Radius of a 50 mm handle, the optimal power-grip size (Grant, Habes and
 * Steward 1992), metres.
 */
const GRIP_RADIUS: number = 0.025;

/*
 * Radius of the third metacarpal head, the fist's striking surface ahead of the
 * knuckle joint, metres.
 */
const KNUCKLE_RADIUS: number = 0.012;

/*
 * Metres a station may sit outside a collider and still count as on it: the
 * colliders are closed sets, so a station on a face or a cap must not miss by
 * rounding.
 */
const SURFACE_BOUNDARY: number = 1e-9;

/*
 * A ray begins at the provider's neutral anatomical station when present.
 * Full surfaces and tangent offsets use the same origin and collider normal.
 */
function regionRayOrigin(
  profile: IAutoMoviePhysicalProfile,
  rays: AutoMovieEngineHumanoidSurfaceRays.ITools,
  region: AutoMovieHumanoidRegion,
  station: IAutoMovieHumanoidSurfaceRegions.IDefinition["station"],
): IAutoMovieVector3 {
  const ear: IAutoMovieVector3 | undefined = profile.earRayOrigin;
  if (ear === undefined || (region !== "earLeft" && region !== "earRight"))
    return rays.station(station);
  const head = rays.at("head");
  return AutoMovieEngineVector3.add(
    head.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(head.worldRotation, ear),
  );
}

/*
 * Each segment's bone's index, in the model's order.
 */
function segmentIndices(
  model: IAutoMovieResolveCenterOfMass.IModel,
): readonly number[] {
  return model.segments.map(
    (segment: IAutoMovieResolveCenterOfMass.ISegment): number =>
      AutoMovieEngineBoneIndex[segment.bone],
  );
}

/*
 * Prepare the posed bone a segment rides on, by its bone's index; a missing bone
 * throws.
 */
function preparePosedSegmentBone(
  segment: IAutoMovieResolveCenterOfMass.ISegment,
  index: number,
): (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBone {
  return (bones: IAutoMovieResolvedBones): IAutoMovieResolvedBone => {
    const bone: IAutoMovieResolvedBone | undefined = bones[index];
    if (bone === undefined)
      throw new Error(`The momentum needs the posed bone ${segment.bone}`);
    return bone;
  };
}

/*
 * Prepare the segment's centre in the bones' common frame, metres.
 */
function prepareSegmentPoint(
  segment: IAutoMovieResolveCenterOfMass.ISegment,
): (bone: IAutoMovieResolvedBone) => IAutoMovieVector3 {
  return (bone: IAutoMovieResolvedBone): IAutoMovieVector3 => {
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      bone.worldRotation,
      segment.point,
    );
    return {
      x: bone.worldPosition.x + offset.x,
      y: bone.worldPosition.y + offset.y,
      z: bone.worldPosition.z + offset.z,
    };
  };
}

/*
 * A fresh three-scalar record crosses the private-state boundary.
 */
function copyVector(value: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: value.x, y: value.y, z: value.z };
}

/*
 * A fresh four-scalar record crosses the private-state boundary.
 */
function copyQuaternion(value: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: value.x, y: value.y, z: value.z, w: value.w };
}

/*
 * One segmental construction consumes actual fresh rest FK, never a public
 * derived-value flag.
 */
function massModelFromRest(
  profile: IAutoMoviePhysicalProfile,
  frames: readonly IAutoMovieResolvedBone[],
): IAutoMovieResolveCenterOfMass.IModel {
  const rest: IAutoMovieResolvedBones = indexResolvedBones(frames);
  const segments: IAutoMovieResolveCenterOfMass.ISegment[] =
    profile.segments.map(
      (
        s: IAutoMoviePhysicalSegment,
      ): IAutoMovieResolveCenterOfMass.ISegment => {
        const bone: IAutoMovieResolvedBone | undefined =
          rest[AutoMovieEngineBoneIndex[s.bone as AutoMovieHumanoidBone]];
        if (bone === undefined)
          throw new Error(`The mass model needs the rig bone ${s.bone}`);
        const origin: IAutoMovieVector3 = s.neutral.position;
        const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          s.neutral.rotation,
          s.centerOfMass,
        );
        world.x = origin.x + world.x;
        world.y = origin.y + world.y;
        world.z = origin.z + world.z;
        const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
          bone.worldRotation,
        );
        return {
          bone: bone.bone,
          mass: s.mass,
          point: AutoMovieEngineQuaternion.rotateVector(
            unturn,
            AutoMovieEngineVector3.subtract(world, bone.worldPosition),
          ),
          inertia: s.inertia,

          // The principal axes go from the segment's neutral frame to the
          // bone's rest frame as the centre does, so a pose turns them by
          // the bone's world rotation alone.
          axes: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              unturn,
              AutoMovieEngineQuaternion.multiply(
                s.neutral.rotation,
                s.inertiaRotation,
              ),
            ),
          ),
        };
      },
    );
  const mass: number = segments.reduce(
    (sum: number, s: IAutoMovieResolveCenterOfMass.ISegment): number =>
      sum + s.mass,
    0,
  );
  if (mass <= 0) throw new Error("The mass model needs a positive total mass");
  return { mass, segments };
}

/*
 * One model segment's rigid part under posed bones.
 */
type IMomentumPart = (
  bones: IAutoMovieResolvedBones,
) => IAutoMovieCombinePhysicalMassProperties.IPart;

/*
 * Prepare to pose one admitted model segment for both the parts-only and combined
 * reductions. Each centre is fresh; the unchanged model's inertia is shared as
 * before, and no bone map survives in the returned part.
 */
function prepareMomentumPart(
  segment: IAutoMovieResolveCenterOfMass.ISegment,
): IMomentumPart {
  const posed: (bones: IAutoMovieResolvedBones) => IAutoMovieResolvedBone =
    preparePosedSegmentBone(segment, AutoMovieEngineBoneIndex[segment.bone]);
  const point: (bone: IAutoMovieResolvedBone) => IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPoint(segment);
  return (
    bones: IAutoMovieResolvedBones,
  ): IAutoMovieCombinePhysicalMassProperties.IPart => {
    const bone: IAutoMovieResolvedBone = posed(bones);
    return {
      mass: segment.mass,
      centerOfMass: point(bone),
      inertia: segment.inertia,
      inertiaRotation: AutoMovieEngineQuaternion.multiply(
        bone.worldRotation,
        segment.axes,
      ),
    };
  };
}

/*
 * The bone a gaze is expressed on: the last link, and the one the eyes ride.
 */
const HEAD: AutoMovieHumanoidBone = "head";

/*
 * The bone that carries whatever the head cannot hold legally.
 */
const NECK: AutoMovieHumanoidBone = "neck";

/*
 * Prepare how much of a need one joint may legally take on one axis.
 *
 * A `null` range is **immobile**, not unconstrained: `prepareValidateJointRom` refuses
 * any non-zero value on an axis whose range is null ("does not move in twist;
 * this axis must be null or 0"), so such a joint's capacity is exactly zero.
 *
 * The share never overshoots and never flips sign, so a range that excludes
 * zero (a rig whose neck rests bent) cannot inject rotation the aim did not ask
 * for: a zero need always yields a zero share.
 */
function prepareShareOf(
  range: IAutoMovieAngleRange | null,
): (need: number) => number {
  if (range === null) return (): number => 0;
  const most: number = Math.max(range.max, 0);
  const least: number = Math.min(range.min, 0);
  return (need: number): number =>
    need >= 0 ? Math.min(need, most) : Math.max(need, least);
}

/*
 * Whether an admitted axis interval has nonzero freedom, preserving null
 * immobility.
 */
function mobile(range: IAutoMovieAngleRange | null): boolean {
  return range !== null && range.max > range.min;
}

/*
 * How far a point, inside or outside, may move along a unit horizontal direction
 * before it leaves the hull, metres; negative when the point is already outside
 * along it.
 */
type IExitHull = (
  point: IAutoMovieVector3,
  direction: IAutoMovieVector3,
) => number;

/*
 * Prepare how far a point may move along a direction before it leaves a convex
 * hull on the floor plane.
 * Parameter hull: The hull's corners in order.
 */
function prepareExit(hull: readonly IAutoMovieVector3[]): IExitHull {
  const margin: (point: IAutoMovieVector3) => number =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(hull);
  const inside: (point: IAutoMovieVector3) => boolean =
    AutoMovieEngineMath.preparePointInHull(hull);
  return (point: IAutoMovieVector3, direction: IAutoMovieVector3): number => {
    if (hull.length < 3 || !inside(point)) return margin(point);
    let best: number = Number.POSITIVE_INFINITY;
    for (let i: number = 0; i < hull.length; i++) {
      const a: IAutoMovieVector3 = hull[i]!;
      const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      const ex: number = b.x - a.x;
      const ez: number = b.z - a.z;
      const denominator: number = direction.x * ez - direction.z * ex;
      if (denominator === 0) continue;
      const s: number =
      ((a.x - point.x) * ez - (a.z - point.z) * ex) / denominator;
      const t: number =
      ((a.x - point.x) * direction.z - (a.z - point.z) * direction.x) /
      denominator;
      if (s >= 0 && t >= 0 && t <= 1) best = Math.min(best, s);
    }
    return best;
  };
}

/*
 * Current rigid-part rates after transferring the bone origin to its COM.
 */
interface IPartRate {
  /*
   * Velocity at this part's centre of mass, common-frame metres per second.
   */
  velocity: IAutoMovieVector3;

  /*
   * Its bone's unchanged angular velocity, common-frame radians per second.
   */
  angular: IAutoMovieVector3;
}

/*
 * A section before its points: centre, the two half dimensions and, for a
 * section the module's axis does not square, its own plane normal.
 */
interface ISection extends Omit<
  IAutoMovieResolveHumanoidRingModules.IRing,
  "points"
> {
  /*
   * The section plane's normal, Human frame; the module's axis when absent.
   */
  normal?: IAutoMovieVector3;
}

/*
 * A position tuple as a vector.
 */
function vector(tuple: readonly [number, number, number]): IAutoMovieVector3 {
  return { x: tuple[0], y: tuple[1], z: tuple[2] };
}

/*
 * A section that keeps its girth circle's area pi r² when its lateral half
 * width becomes `breadth`: depth = r²/breadth.
 */
function section(
  centre: IAutoMovieVector3,
  radius: number,
  breadth: number,
): ISection {
  return { centre, depth: (radius * radius) / breadth, breadth };
}

/*
 * Points per ring: the body's one level of detail, independent of its
 * dimensions.
 */
const SIDES: number = 8;

/*
 * Waist breadth over shoulder breadth (convention: adult waist breadth about
 * three quarters of biacromial).
 */
const WAIST_SHARE: number = 0.75;

/*
 * Chest breadth over shoulder breadth (convention: adult chest breadth about
 * 0.85 of biacromial).
 */
const CHEST_SHARE: number = 0.85;

/*
 * A leaf segment's end ring over its girth radius, the display convention for a
 * bevelled tip.
 */
const TIP_BEVEL: number = 0.5;

/*
 * A phalanx of the hand: the physical profile gives it a girth-radius capsule
 * rather than the hull of its rings (`AutoMovieHumanCanonicalSolids`' own
 * `DIGIT`), so its drawn rings are kept within that capsule.
 */
const HAND_DIGIT: RegExp =
  /(?:Thumb|Index|Middle|Ring|Little)(?:Metacarpal|Proximal|Intermediate|Distal)$/;

/* Rear overlap for the stock junction's qualified 25° pitch witness. */
const NECK_PITCH_TANGENT: number = Math.tan((25 * Math.PI) / 180);

/*
 * The upward axis of the Human frame.
 */
const RING_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * The lateral axis of the Human frame, shared by both sides.
 */
const RING_LEFT: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * Each foot's own long axis, where the rest pose shows one.
 */
interface IFootAxes {
  left: IAutoMovieVector3 | undefined;
  right: IAutoMovieVector3 | undefined;
}

/*
 * The digits, as their rig bone names spell them.
 */
const DIGITS = ["Thumb", "Index", "Middle", "Ring", "Little"] as const;

/*
 * Actual world observations owned only by one extent calculation.
 */
interface IPlaced {
  /*
   * Original region key, preserving callback/output order.
   */
  name: AutoMovieHumanoidRegion;

  /*
   * Existing region bone passed to the caller's breadth reader.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * Fresh world point in metres.
   */
  point: IAutoMovieVector3;

  /*
   * Fresh world-facing direction used by the existing positive-dot gate.
   */
  normal: IAutoMovieVector3;
}

/*
 * The least extent of a region, metres: the 10 mm a pressed skin gives, the
 * tolerance a contact on it is read against.
 */
const CONTACT: number = 0.01;

/*
 * The bones a table by bone index holds.
 */
function countDefined(table: readonly (object | undefined)[]): number {
  let count: number = 0;
  for (const bone of table) if (bone !== undefined) ++count;
  return count;
}

type IClamp = {
  (joint: IAutoMovieJointPose): IAutoMovieJointPose;
  /*
   * Set only by this owner's factories; carries the source constraint.
   */
  readonly owned?: IOwnedJointClamp;
};

/** The authored constraint attached to the clamp that uses it. */
interface IOwnedJointClamp {
  readonly producer: IClamp;
  readonly constraint: IAutoMovieJointConstraint | null | undefined;
}

/* Attach a fixed declaration to the exact callable it describes. */
function declareOwnedClamp<Clamp extends IClamp>(
  clamp: Clamp,
  constraint: IOwnedJointClamp["constraint"],
): Clamp {
  const owned: IOwnedJointClamp = Object.freeze({ producer: clamp, constraint });
  return Object.defineProperty(clamp, "owned", { value: owned });
}

/*
 * Shared constraint gate and closure delegating every projection to
 * prepareClampJointRom's reader. The supplied reader still runs exactly once for
 * a constrained joint; only internal standalone/indexed readers omit their own
 * unused box/cone frames. The clamp carries the constraint it was made from.
 */
function prepareConstraintClamp(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint | null,
  readRig: () => IAutoMovieJointRotationFrame | undefined,
): (joint: IAutoMovieJointPose) => IAutoMovieJointPose {
  return declareOwnedClamp(
    prepareConstraintPair(bone, constraint, readRig).joint,
    constraint,
  );
}

/*
 * One bone's record clamp and its angle-taking form, sharing one constraint and
 * one prepared frame read once.
 */
function prepareConstraintPair(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint | null,
  readRig: () => IAutoMovieJointRotationFrame | undefined,
): IPair {
  if (constraint === null)
    return {
      joint: (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint,
      values: (
        bone: AutoMovieHumanoidBone,
        flexion: number | null,
        abduction: number | null,
        twist: number | null,
      ): IAutoMovieJointPose => ({ bone, flexion, abduction, twist }),
    };
  const source: IAutoMovieJointRotationFrame | undefined = readRig();
  const rig: IAutoMoviePreparedJointRotationFrame | undefined =
    source === undefined ||
    constraint.swingTwist === undefined ||
    constraint.swingTwist === null
      ? undefined
      : AutoMovieEngineSwingTwistRange.prepare(bone, source, constraint);
  const clamp: ReturnType<typeof prepareClampJointRomValues> =
    prepareClampJointRomValues(bone, constraint, rig);
  return {
    joint: (joint: IAutoMovieJointPose): IAutoMovieJointPose =>
      clamp(joint.flexion, joint.abduction, joint.twist, joint),
    values: (
      _bone: AutoMovieHumanoidBone,
      flexion: number | null,
      abduction: number | null,
      twist: number | null,
    ): IAutoMovieJointPose => clamp(flexion, abduction, twist),
  };
}

/*
 * A joint clamp read from a bone and its three clinical angles.
 */
type IValues = (
  bone: AutoMovieHumanoidBone,
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
) => IAutoMovieJointPose;

/*
 * One bone's two clamp forms.
 */
interface IPair {
  /*
   * The record clamp.
   */
  joint: IClamp;

  /*
   * The angle-taking form.
   */
  values: IValues;
}

/*
 * The frame a swing-twist gate reads a joint in: the caller's prepared one, or
 * the humanoid tables' for an entry that has none; nothing for an ungated
 * constraint.
 */
function gatedRange(
  bone: AutoMovieHumanoidBone,
  constraint: IAutoMovieJointConstraint,
  rig: IAutoMoviePreparedJointRotationFrame | undefined,
): IAutoMoviePreparedJointRotationFrame | undefined {
  return constraint.swingTwist === undefined || constraint.swingTwist === null
    ? undefined
    : (rig ?? AutoMovieEngineSwingTwistRange.humanoid(bone, constraint));
}

/*
 * A swing-twist gate's faults of one rotation, reported in order.
 */
type IRomGate = (
  rotation: IAutoMovieQuaternion,
  report: AutoMovieEngineKinematics.IRomReport,
) => void;

/*
 * Prepare a swing-twist gate's faults of one rotation on the range's own frame:
 * the swing past its reach, then the twist past its interval.
 */
function prepareGate(
  swingTwist: NonNullable<IAutoMovieJointConstraint["swingTwist"]>,
  range: IAutoMoviePreparedJointRotationFrame,
): IRomGate {
  const read: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistRange.IReading =
    AutoMovieEngineSwingTwistRange.prepareRead(range);
  const radius: (azimuth: number) => number =
    AutoMovieEngineSwingTwistRange.prepareRadius(range);
  const twist: IAutoMovieAngleRange = swingTwist.twist;
  const alias: (angle: number) => number =
    AutoMovieEngineMath.prepareNearestAngleAlias(twist);
  return (
    rotation: IAutoMovieQuaternion,
    report: AutoMovieEngineKinematics.IRomReport,
  ): void => {
    const reading: IAutoMovieSwingTwistRange.IReading = read(rotation);
    const reach: number = radius(reading.azimuth);
    const swingExcess: number = Math.max(0, reading.swing - reach);
    const turned: number = alias(reading.twist);
    const twistExcess: number = Math.max(
      0,
      twist.min - turned,
      turned - twist.max,
    );
    // Use the same boundary as clamping, including the rotation's round trip.
    if (swingExcess + twistExcess <= SWING_TWIST_EDGE) return;
    if (swingExcess > 0) report("swing", reading.swing, swingExcess);
    if (twistExcess > 0) report("twist", turned, twistExcess);
  };
}

/*
 * Clinical axes in the scanner's report order.
 */
const SCANNED_AXES: readonly ["flexion", "abduction", "twist"] = [
  "flexion",
  "abduction",
  "twist",
] as const;
