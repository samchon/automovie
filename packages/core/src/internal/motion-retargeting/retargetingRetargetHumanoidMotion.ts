import {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieMotion,
  type IAutoMovieBone,
  type IAutoMovieConstraintValidation,
  type IAutoMovieHumanoidRetargetProps,
  type IAutoMovieHumanoidRetargetResult,
  type IAutoMovieHumanoidRigCharacterization,
  type IAutoMovieRestFrame,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieCoreHumanoidJointAxes } from "../../kinematics/joint/AutoMovieCoreHumanoidJointAxes";
import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import { AutoMovieCoreMotionRetargeting } from "../../motion/retarget/AutoMovieCoreMotionRetargeting";
import { AutoMovieCoreHumanoidRestFrame } from "../../rom/AutoMovieCoreHumanoidRestFrame";
import { AutoMovieCoreMotionValidation } from "../../validation/AutoMovieCoreMotionValidation";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { appendNested } from "../validation-shared/appendNested";
import type { IRetargetHumanoidMotionSourceSpan } from "./IRetargetHumanoidMotionSourceSpan";
import type { IRetargetHumanoidMotionTargetSpan } from "./IRetargetHumanoidMotionTargetSpan";
import { RETARGET_EPSILON } from "./RETARGET_EPSILON";
import type { IAbsentBones } from "./IAbsentBones";
import { characterizeRig } from "./characterizeRig";
import { collectRequiredBones } from "./collectRequiredBones";
import { foldAbsentBones } from "./foldAbsentBones";
import { planAbsentBones } from "./planAbsentBones";
import { prepareSiteContacts } from "./prepareSiteContacts";
import { restHipsHeight } from "./restHipsHeight";
import { restVerticalSpan } from "./restVerticalSpan";
import { retargetMotion } from "./retargetMotion";
import { retargetingPreparePreserveRetargetContacts } from "./retargetingPreparePreserveRetargetContacts";
import { validateAxes } from "./validateAxes";
import { validateBinding } from "./validateBinding";
import { validateSkeleton } from "./validateSkeleton";

/**
 * Retarget an admitted clinical clip from one normalized rig to another,
 * scaling root translation by positive explicit scale or target/source rest hips
 * height and preserving root rotation. A chest, upper chest, neck or shoulder the
 * target lacks passes its rotation to the bones below it. Source, rig/mapping and
 * enabled static-contact or target-ROM failures return null with located
 * findings. Dynamic ground callback failures propagate, and contact residual
 * warnings may accompany a successful motion.
 *
 * The hips ratio is the one of `Vrm10Retarget.Retarget` in vrm-c's UniVRM at
 * 0c9d3359e6. MIT License, Copyright (c) 2020 VRM Consortium, Copyright (c) 2018
 * Masataka SUMI for MToon.
 */
export function retargetingRetargetHumanoidMotion(
  props: IAutoMovieHumanoidRetargetProps,
): IAutoMovieHumanoidRetargetResult {
  const collector: IAutoMovieViolationCollector =
    new AutoMovieCoreViolationCollector();
  const bones: IAbsentBones = planAbsentBones(
    collectRequiredBones(props),
    props.requiredBones ?? [],
    props.source,
    props.target,
  );
  const requiredBones: AutoMovieHumanoidBone[] = bones.required;

  const sourceValidation: IAutoMovieConstraintValidation =
    AutoMovieCoreMotionValidation.validateMotion({
      motion: props.motion,
      skeleton: props.source,
    });
  appendNested(collector, sourceValidation, (path: string): string =>
    path.replace("$input", "$input.motion"),
  );

  const sourceAdmitted: boolean = validateSkeleton(
    "source",
    props.source,
    requiredBones,
    collector,
  );
  const targetAdmitted: boolean = validateSkeleton(
    "target",
    props.target,
    requiredBones,
    collector,
  );
  validateBinding(
    "sourceBinding",
    props.sourceBinding,
    requiredBones,
    collector,
  );
  validateBinding(
    "targetBinding",
    props.targetBinding,
    requiredBones,
    collector,
  );
  // Resolved once: the characterization, the contact pass's source FK, and the
  // contact pass's target FK must all read the clip through the same tables,
  // with each rig's declared bone axes over the host table.
  const sourceJointAxes: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  > = skeletonJointAxes(
    props.source,
    props.sourceJointAxes ?? AutoMovieCoreHumanoidJointAxes,
  );
  const targetJointAxes: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  > = skeletonJointAxes(
    props.target,
    props.targetJointAxes ?? AutoMovieCoreHumanoidJointAxes,
  );
  validateAxes(
    "sourceJointAxes",
    props.sourceJointAxes ?? AutoMovieCoreHumanoidJointAxes,
    collector,
  );
  validateAxes(
    "targetJointAxes",
    props.targetJointAxes ?? AutoMovieCoreHumanoidJointAxes,
    collector,
  );
  AutoMovieCoreMotionRetargeting.validateRetargetContacts(
    props.contacts,
    props.motion.duration,
    collector,
  );
  if (
    sourceValidation.success &&
    props.contacts?.enabled !== false &&
    props.contacts?.plants?.length
  ) {
    const first: (time: number) => number =
      AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
        props.motion.keyframes.length,
        (index: number): number => props.motion.keyframes[index]!.time,
      );
    for (const [index, { start }] of props.contacts.plants.entries())
      if (
        start >= 0 &&
        start <= props.motion.duration &&
        props.motion.keyframes[first(start)]?.time !== start
      )
        collector.push(
          "temporal",
          `$input.contacts.plants[${index}].start`,
          "a planted foot needs an authored key at its start",
          start,
        );
  }

  if (props.contacts?.enabled !== false && props.contacts?.sites?.length)
    for (const [name, frame] of Object.entries(props.contacts.sockets ?? {}))
      if (
        !props.target.bones.some(
          ({ bone }: IAutoMovieBone): boolean => bone === frame.bone,
        )
      )
        collector.push(
          "type",
          `$input.contacts.sockets.${name}.bone`,
          "the target does not carry this socket's bone",
          frame.bone,
        );

  const sourceSpan: IRetargetHumanoidMotionSourceSpan | null = sourceAdmitted
    ? restVerticalSpan(props.source)
    : null;
  const targetSpan: IRetargetHumanoidMotionTargetSpan | null = targetAdmitted
    ? restVerticalSpan(props.target)
    : null;
  // A skeleton that was not admitted has no rest height to scale by.
  const sourceHeight: number | null = sourceSpan?.height ?? null;
  const targetHeight: number | null = targetSpan?.height ?? null;
  if (sourceHeight === null || sourceHeight <= RETARGET_EPSILON)
    collector.push(
      "range",
      "$input.source.scale",
      "source skeleton rest height must be > 0 to derive root scale",
      sourceHeight,
    );
  if (targetHeight === null || targetHeight <= RETARGET_EPSILON)
    collector.push(
      "range",
      "$input.target.scale",
      "target skeleton rest height must be > 0 to derive root scale",
      targetHeight,
    );

  const sourceHips: number =
    sourceSpan === null ? 0 : restHipsHeight(props.source, sourceSpan.floor);
  const targetHips: number =
    targetSpan === null ? 0 : restHipsHeight(props.target, targetSpan.floor);
  const rootScale: number =
    props.rootScale ??
    (sourceHips > RETARGET_EPSILON ? targetHips / sourceHips : 0);
  if (rootScale <= 0)
    collector.push(
      "range",
      "$input.rootScale",
      "rootScale must be > 0; without one, both rigs need rest hips above the ground",
      props.rootScale ?? rootScale,
    );

  const admitted: IAutoMovieConstraintValidation = collector.toValidation();
  if (!admitted.success) return admitted;
  if (sourceHeight === null || targetHeight === null)
    throw new Error("An admitted retarget rig must have a prepared rest height");

  const sourceRestFrames: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  > = props.sourceRestFrames ?? AutoMovieCoreHumanoidRestFrame;
  const targetRestFrames: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>
  > = props.targetRestFrames ?? AutoMovieCoreHumanoidRestFrame;

  const source: IAutoMovieHumanoidRigCharacterization = characterizeRig({
    skeleton: props.source,
    binding: props.sourceBinding,
    height: sourceHeight,
    jointAxes: sourceJointAxes,
    restFrames: sourceRestFrames,
  });
  const target: IAutoMovieHumanoidRigCharacterization = characterizeRig({
    skeleton: props.target,
    binding: props.targetBinding,
    height: targetHeight,
    jointAxes: targetJointAxes,
    restFrames: targetRestFrames,
  });
  const scaled: IAutoMovieMotion = retargetMotion(
    foldAbsentBones(
      props.motion,
      bones,
      props.source,
      sourceJointAxes,
      sourceRestFrames,
    ),
    props.target.id,
    rootScale,
    props.id,
  );

  const contactsEnabled: boolean = props.contacts?.enabled ?? true;
  const preserved: IAutoMovieMotion = contactsEnabled
    ? retargetingPreparePreserveRetargetContacts({
        source: props.source,
        target: props.target,
        rootScale,
        sourceFloor: sourceSpan!.floor,
        sourceJointAxes,
        sourceRestFrames,
        targetJointAxes,
        targetRestFrames,
        contacts: props.contacts,
        collector,
      }, "clip")({ sourceMotion: props.motion, retargeted: scaled })
    : scaled;
  const { motion, contacts }: ReturnType<
    ReturnType<typeof prepareSiteContacts>
  > =
    contactsEnabled && props.contacts?.sites?.length
      ? prepareSiteContacts(
          {
            skeleton: props.target,
            jointAxes: targetJointAxes,
            restFrames: targetRestFrames,
          },
          props.contacts,
          collector,
        )(preserved)
      : { motion: preserved, contacts: [] };

  const targetValidation: IAutoMovieConstraintValidation =
    AutoMovieCoreMotionValidation.validateMotion({
      motion,
      skeleton: props.target,
    });
  appendNested(collector, targetValidation, (path: string): string => path);
  const result: IAutoMovieConstraintValidation = collector.toValidation();
  const useContacts: boolean = targetValidation.success && contactsEnabled;
  if (!targetValidation.success) {
    if (result.success)
      throw new Error("The retargeting result lost its target-motion findings.");
    if (motion === scaled || !AutoMovieCoreMotionValidation.validateMotion({
      motion: scaled,
      skeleton: props.target,
    }).success)
      return result;
  }

  return {
    ...result,
    value: {
      motion: useContacts ? motion : scaled,
      characterization: {
        source,
        target,
        rootScale,
        facing: "preserve-authored",
        romPolicy: "target-override-then-default-humanoid",
        contactPolicy: useContacts
          ? "pin-source-contacts"
          : "carry-joint-angles",
        requiredBones,
      },
      contacts: useContacts ? contacts : [],
    },
  };
}
