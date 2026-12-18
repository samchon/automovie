import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartMeetingPose,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionInfluence,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { HUMAN_POSTURE_LIMBS } from "../../body-kinematics/HUMAN_POSTURE_LIMBS";
import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { prepareAssembleSelectedHumanPosture } from "../../body-kinematics/prepareAssembleSelectedHumanPosture";
import { prepareDisplayHumanPosture } from "../../body-kinematics/prepareDisplayHumanPosture";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanChangeKey } from "../../prepared-tracks/IHumanChangeKey";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareHumanTrunkChange } from "../../prepared-tracks/prepareHumanTrunkChange";
import { humanBeneathPosed } from "../../reference-frames/humanBeneathPosed";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { readHumanPostureRootFrame } from "../../reference-frames/readHumanPostureRootFrame";
import { influenceKeyTimes } from "../../trunk-authoring/influenceKeyTimes";
import type { IMotionViolation } from "../terms/IMotionViolation";
import { refuseMotionTerm } from "../terms/refuseMotionTerm";
import { admitMeetingPose } from "./admitMeetingPose";
import type { IMeetingPoseAnchor } from "./IMeetingPoseAnchor";
import type { IMeetingPoseContact } from "./IMeetingPoseContact";
import type { IMeetingPoseJoint } from "./IMeetingPoseJoint";
import type { IMeetingPoseSolution } from "./IMeetingPoseSolution";
import { solveMeetingPose } from "./solveMeetingPose";

/**
 * Hold this performer's part of a key pose that several performers share.
 *
 * All performers are fitted in one problem (`solveMeetingPose`), which reads
 * their bodies and the declaration alone. So no performer waits for another's
 * motion, and each one's fit is the same.
 *
 * The body comes to the pose from what it does beneath, holds it in the live
 * frame and goes back. The limbs close on the pose's own wrists and ankles. A
 * foot anchored where it already stands keeps its support.
 *
 * @param context The performer, its cast and the parts prepared beneath.
 * @param phases The clock that names the pose's instants.
 * @param props The roles, the frame, the key pose, its contacts and the window.
 * @param path The operand's address, for the findings.
 * @returns The performer's part, or a finding: a role or joint that is missing,
 *   or each contact, anchor and range that the bodies cannot meet and by how
 *   much.
 */
export function prepareMeetingPose<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanPartMeetingPose<Instant>["props"],
  path: string,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  null
> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const from: number = phases.time(props.start);
  const to: number = props.end === undefined ? phases.end : phases.time(props.end);
  if (to < from)
    return refuseHumanMotion(
      {
        performer: context.subject,
        kind: "parameter",
        axis: `${path}.props.end`,
        value: props.end,
        feasible: { kind: "range", minimum: from, maximum: null, unit: "s" },
        reason: `the pose is left at ${to.toFixed(3)} s, before it is reached at ${from.toFixed(3)} s`,
        fix: "name a closing instant at or after the opening one",
      },
      context.offset + from,
    );
  const admitted: ReturnType<typeof admitMeetingPose> = admitMeetingPose(
    context,
    props,
    path,
  );
  if (!admitted.success) return admitted;
  const { role, bodies, keys: poses, contacts, anchors } = admitted.value;
  const { postures, violations }: IMeetingPoseSolution = solveMeetingPose(
    bodies,
    poses,
    contacts,
    anchors,
  );
  if (violations.length !== 0)
    return refuseMotionTerm({
      type: "coupled",
      path,
      second: context.offset + from,
      violations: violations.map(
        ({ path: named, amount }: IMotionViolation): IMotionViolation => ({
          path: `${path}.props.${named}`,
          amount,
        }),
      ),
    });
  const fitted: IAutoMovieMotionHumanPosture = postures[role]!;
  const stood: IAutoMovieRigidTransform = readHumanPostureRootFrame(fitted);

  const influence: IAutoMovieMotionInfluence = {
    start: 0,
    end: phases.end,
    rise: from,
    fall: phases.end - to,
    peak: 1,
  };
  const observe: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context, phases.end);
  const display: ReturnType<typeof prepareDisplayHumanPosture> =
    prepareDisplayHumanPosture(body);
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
    prepareAssembleSelectedHumanPosture(body, body.skeleton.bones);
  const frame: ReturnType<typeof prepareReferenceFrameAt> =
    prepareReferenceFrameAt(context, { target: props.frame });
  const trunk: ReadonlySet<string> = new Set(
    Object.keys(fitted.joints).filter(
      (bone: string): boolean =>
        !Object.values(body.chains).some(({ chain }): boolean =>
          [chain.upper, chain.lower, chain.effector].some(
            (each: AutoMovieHumanoidBone): boolean => each === bone,
          ),
        ),
    ),
  );

  const keys: IPlaced[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const { type, time } of influenceKeyTimes(influence, true)) {
    const observed: ReturnType<typeof observe> = observe(time);
    warnings.push(...(observed.warnings ?? []));
    if (!observed.success) return withContactWarnings(observed, { warnings });
    const pose: IAutoMoviePose = display(observed.value);
    const beneath: IAutoMovieMotionHumanPosture = humanBeneathPosed(
      pose,
      observed.value,
    );
    const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(pose);
    if (time < from || to < time) {
      keys.push({
        change: { type, time, beneath, changed: beneath },
        observed: observed.value,
        before: bones,
        pose,
        bones,
      });
      continue;
    }
    const read: ReturnType<typeof frame> = frame(time);
    warnings.push(...(read.warnings ?? []));
    if (!read.success) return withContactWarnings(read, { warnings });
    const root: IAutoMovieRigidTransform =
      AutoMovieCoreRigidTransform.prepareCompose(read.value)(stood);
    const changed: IAutoMovieMotionHumanPosture = {
      ...beneath,
      root: root.position,
      ...humanPostureHeadingAngles(root.rotation),
      joints: { ...beneath.joints, ...fitted.joints },
    };
    const held: IAutoMoviePose = assemble(changed).pose;
    keys.push({
      change: {
        type,
        time,
        beneath,
        // The limbs' own joints follow from their goals.
        changed: {
          ...changed,
          joints: {
            ...beneath.joints,
            ...Object.fromEntries(
              Object.entries(fitted.joints).filter(([bone]): boolean =>
                trunk.has(bone),
              ),
            ),
          },
        },
      },
      observed: observed.value,
      before: bones,
      pose: held,
      bones: body.poseResolution.resolveMap(held),
      frame: read.value,
    });
  }

  const limbs: IAutoMovieMotionHumanPreparedTrack[] = [];
  for (const limb of HUMAN_POSTURE_LIMBS) {
    const chain: IAutoMoviePlantChain | undefined = body.chains[limb]?.chain;
    if (
      chain === undefined ||
      staysPlanted(limb, chain, role, contacts, anchors, keys)
    )
      continue;
    const track: ReturnType<typeof prepareHumanLimbTrackResult> =
      prepareHumanLimbTrackResult({
        body,
        limb,
        start: influence.start,
        end: influence.end,
        command: "meetingPose",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: keys.map(
          ({ change, pose, bones }: IPlaced): IHumanLimbKey => {
            const tip: IAutoMovieResolvedBone =
              bones[AutoMovieCoreBoneIndex[chain.effector]]!;
            return {
              type: change.type,
              time: change.time,
              goal: {
                point: tip.worldPosition,
                rotation: tip.worldRotation,
                bend: bones[AutoMovieCoreBoneIndex[chain.lower]]!.worldPosition,
              },
              pose,
            };
          },
        ),
      });
    if (!track.success) return withContactWarnings(track, { warnings });
    warnings.push(...(track.warnings ?? []));
    limbs.push(track.value);
  }
  return withContactWarnings(
    {
      success: true,
      value: prepareHumanPart({
        tracks: [
          ...prepareHumanTrunkChange(
            keys.map(({ change }: IPlaced): IHumanChangeKey => change),
            influence.start,
            influence.end,
          ),
          ...limbs,
        ],
      }),
    },
    { warnings },
  );
}

/**
 * Whether a limb's goal beneath already holds its tip at the pose's anchor. No
 * contact may name the limb, whose bend the goal beneath decides.
 */
function staysPlanted(
  limb: AutoMovieHumanLimb,
  { upper, lower, effector }: IAutoMoviePlantChain,
  role: number,
  contacts: readonly IMeetingPoseContact[],
  anchors: readonly IMeetingPoseAnchor[],
  keys: readonly IPlaced[],
): boolean {
  const point: IAutoMovieVector3 | undefined = anchors.find(
    (anchor: IMeetingPoseAnchor): boolean =>
      anchor.role === role && anchor.bone === effector,
  )?.point;
  if (
    point === undefined ||
    contacts
      .flatMap(({ a, b }: IMeetingPoseContact) => [a, b])
      .some(
        (joint: IMeetingPoseJoint): boolean =>
          joint.role === role &&
          (joint.bone === upper ||
            joint.bone === lower ||
            joint.bone === effector),
      )
  )
    return false;
  return keys.every(
    ({ observed, before, frame }: IPlaced): boolean =>
      observed.limbs[limb] !== undefined &&
      (frame === undefined ||
        AutoMovieCoreVector3.distance(
          before[AutoMovieCoreBoneIndex[effector]]!.worldPosition,
          AutoMovieCoreVector3.add(
            frame.position,
            AutoMovieCoreQuaternion.rotateVector(frame.rotation, point),
          ),
        ) <= AutoMovieCoreFilmTolerance.REFINEMENT),
  );
}

/** The body at one key of the window. */
interface IPlaced {
  /** The root and trunk beneath and changed. */
  readonly change: IHumanChangeKey;

  /** The posture beneath, with its goals. */
  readonly observed: IAutoMovieMotionHumanPosture;

  /** The displayed bones beneath. */
  readonly before: IAutoMovieResolvedBones;

  /** The pose shown at the key. */
  readonly pose: IAutoMoviePose;

  /** Its bones. */
  readonly bones: IAutoMovieResolvedBones;

  /** The pose's frame, where the key pose is held. */
  readonly frame?: IAutoMovieRigidTransform;
}
