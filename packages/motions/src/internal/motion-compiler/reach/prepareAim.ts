import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartAim,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { humanChainBetween } from "../../limb-chain-placement/humanChainBetween";
import { humanInfluenceKeys } from "../../motion-influence/humanInfluenceKeys";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { preparePlacePreparedBone } from "../../prepared-track-sampling/preparePlacePreparedBone";
import type { IHumanTrackKeys } from "../../prepared-tracks/IHumanTrackKeys";
import { prepareHumanAimTrack } from "../../prepared-tracks/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { aimChainWeights } from "./aimChainWeights";
import { prepareAimHeldSite } from "./prepareAimHeldSite";
import { prepareMeasureAimMiss } from "./prepareMeasureAimMiss";
import { prepareTurnAim } from "./prepareTurnAim";

/**
 * Turn a chain of joints so the axis it carries points at a target.
 *
 * The posture beneath is sampled first and the chain turns over it, as in
 * ozz-animation 744eb9d99f `samples/look_at/sample_look_at.cc`
 * (`prepareTurnAim`). A live target is followed at every read by an `aim`
 * track. A frozen one holds the joints solved at each end of the held span.
 * Both are measured with the law that plays.
 *
 * Only those ends are measured. Between them a live target could still leave
 * what the joints reach.
 *
 * @param context The performer and the parts prepared beneath the aim.
 * @param phases The clock that names the window's instants.
 * @param props The carried axis, the chain's root, the target and the window.
 * @param path The operand's address, for the findings.
 * @returns The aiming part, or a `reach` finding on the target with the angle
 *   that is left when the joints' ranges keep the axis from it.
 */
export function prepareAim<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanPartAim<Instant>["props"],
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const timed: ReturnType<typeof phases.influence> = phases.influence(props);
  if (!timed.success) return timed;
  const influence: IAutoMovieMotionInfluence = timed.value;
  const warnings: IAutoMovieMotionError[] = [...(timed.warnings ?? [])];
  const line: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    `${path}.props.axis`,
    AutoMovieCoreVector3.length(props.axis),
    {
      kind: "range", minimum: 0, maximum: Number.MAX_VALUE, unit: "",
      open: "minimum",
    },
  );
  if (!line.success) return withContactWarnings(line, { warnings });
  if (props.delay !== undefined) {
    const late: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      `${path}.props.delay`,
      props.delay,
      { kind: "range", minimum: 0, maximum: Number.MAX_VALUE, unit: "s" },
    );
    if (!late.success) return withContactWarnings(late, { warnings });
  }
  const { effector, root }: typeof props = props;
  const { left, right } = context.entry.holds;
  const carrier: AutoMovieHumanoidBone | null =
    effector.type === "bone"
      ? effector.bone
      : left === effector.prop
        ? "leftHand"
        : right === effector.prop
          ? "rightHand"
          : null;
  if (carrier === null)
    return withContactWarnings(refuseHumanMotion({
      kind: "affordance",
      performer: context.subject,
      axis: `${path}.props.effector`,
      value: effector,
      reason: "no hand holds the aimed prop as the action begins",
      fix: "take hold of the prop in an earlier action, or aim a bone",
    }, context.offset), { warnings });
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const bones: AutoMovieHumanoidBone[] | null = humanChainBetween(
    body,
    root,
    carrier,
  );
  if (bones === null)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${path}.props.root`,
      value: root,
      reason: `${carrier} does not descend from ${root}, so no chain from it turns the axis`,
      fix: `name ${carrier} or one of its ancestors as the root`,
    }, context.offset + influence.start), { warnings });

  const beneath: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context);
  let offset: IAutoMovieRigidTransform | undefined;
  if (effector.type === "held") {
    const opened: ReturnType<typeof beneath> = beneath(influence.start);
    if (!opened.success) return withContactWarnings(opened, { warnings });
    warnings.push(...(opened.warnings ?? []));
    const site: ReturnType<typeof prepareAimHeldSite> = prepareAimHeldSite(
      context,
      effector,
      preparePlacePreparedBone(body, carrier)(opened.value),
      opened.value,
      influence.start,
      `${path}.props.effector`,
    );
    if (!site.success) return withContactWarnings(site, { warnings });
    warnings.push(...(site.warnings ?? []));
    offset = site.value;
  }

  // No other aim of the action turns this chain from this second.
  const input: string = `aim.${root}.${carrier}.${influence.start}`;
  const window: IHumanTrackKeys = humanInfluenceKeys(influence);
  const aimed: IAutoMovieResult<IAutoMovieMotionHumanPreparedAim, IAutoMovieMotionError, null> =
    prepareHumanAimTrack({
      ...window,
      input,
      bones,
      weights: aimChainWeights(bones.length),
      axis: offset === undefined
        ? props.axis
        : AutoMovieCoreQuaternion.rotateVector(offset.rotation, props.axis),
      ...(offset === undefined ? {} : { point: offset.position }),
    }, context);
  if (!aimed.success) return withContactWarnings(aimed, { warnings });

  const live: boolean = props.track !== "frozen";
  const readTarget: ReturnType<typeof prepareReferenceFrameAt> =
    prepareReferenceFrameAt(context, {
      target: props.target,
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    });
  const frozen: ReturnType<typeof readTarget> | undefined = live
    ? undefined
    : readTarget(influence.start);
  if (frozen?.success === false)
    return withContactWarnings(frozen, { warnings });
  warnings.push(...(frozen?.warnings ?? []));

  const tolerance: IAutoMovieMotionHumanDefault.INumbered = defaultsNumber(
    context,
    { key: "contact.turn" },
  );
  const turn: ReturnType<typeof prepareTurnAim> = prepareTurnAim(
    body,
    aimed.value,
  );
  const measure: ReturnType<typeof prepareMeasureAimMiss> =
    prepareMeasureAimMiss(body, aimed.value);
  const full: number = influence.start + influence.rise;
  const back: number = influence.end - influence.fall;
  const held: { time: number; posture: IAutoMovieMotionHumanPosture }[] = [];
  for (const time of back > full ? [full, back] : [full]) {
    const under: ReturnType<typeof beneath> = beneath(time);
    if (!under.success) return withContactWarnings(under, { warnings });
    warnings.push(...(under.warnings ?? []));
    const goal: ReturnType<typeof readTarget> = frozen ?? readTarget(time);
    if (!goal.success) return withContactWarnings(goal, { warnings });
    if (frozen === undefined) warnings.push(...(goal.warnings ?? []));
    const posture: IAutoMovieMotionHumanPosture = turn(
      under.value,
      goal.value.position,
      1,
    );
    const miss: number = measure(posture, goal.value.position);
    if (miss > tolerance.value)
      return withContactWarnings(refuseHumanMotion({
        kind: "reach",
        performer: context.subject,
        axis: `${path}.props.target`,
        value: miss,
        reason: `at ${time.toFixed(3)} s the chain from ${root} turns the axis no nearer than ${miss.toFixed(1)} degrees of the target`,
        fix: "start the chain from a joint nearer the trunk, or turn the body toward the target first",
      }, context.offset + time, goal.value.position), { warnings });
    held.push({ time, posture });
  }

  if (live)
    return withContactWarnings({ success: true, value: prepareHumanPart({
      tracks: [aimed.value],
      inputs: [{
        name: input,
        target: props.target,
        ...(props.delay === undefined ? {} : { delay: props.delay }),
      }],
      defaults: [tolerance.use],
    }) }, { warnings });
  return withContactWarnings({ success: true, value: prepareHumanPart({
    tracks: bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          ...window,
          bone,
          blend: "replace",
          angles: held.map(
            ({ time, posture }): AutoMovieCoreMotionKeyCurve.IVectorKey => {
              const [x, y, z]: readonly [number, number, number] =
                posture.joints[bone]!;
              return { type: "stop", time, value: { x, y, z } };
            },
          ),
        }),
    ),
    defaults: [tolerance.use],
  }) }, { warnings });
}
