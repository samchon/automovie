import {
  AutoMovieCoreMotionChain,
  AutoMovieCoreQuaternion,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionChain,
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
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareHumanChainPlace } from "../../body-kinematics/prepareHumanChainPlace";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanChainPlaced } from "../../limb-chain-placement/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../../limb-chain-placement/IHumanChainPrepared";
import { humanChainBetween } from "../../limb-chain-placement/humanChainBetween";
import { prepareHumanChain } from "../../limb-chain-placement/prepareHumanChain";
import { prepareHumanChainWrite } from "../../limb-chain-placement/prepareHumanChainWrite";
import { humanInfluenceKeys } from "../../motion-influence/humanInfluenceKeys";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanTrackKeys } from "../../prepared-tracks/IHumanTrackKeys";
import { prepareHumanAimTrack } from "../../prepared-tracks/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { LEFT } from "../../reference-frames/LEFT";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { UP } from "../../reference-frames/UP";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { AIM_VERTICAL } from "./AIM_VERTICAL";
import { prepareAimHeldSite } from "./prepareAimHeldSite";

/**
 * Turn a chain of joints so the axis it carries points at a target.
 *
 * Follows ozz-animation's `samples/look_at/sample_look_at.cc`: the posture
 * beneath is sampled first, every joint of the chain takes a share of the turn
 * that remains, and the carrying joint takes all of it, so the axis arrives.
 * A live target is followed at every read by an `aim` track. A frozen one is
 * solved here, once for each end of the held span.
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

  const chain: IHumanChainPrepared = prepareHumanChain(body, bones);
  const place: ReturnType<typeof prepareHumanChainPlace> =
    prepareHumanChainPlace(body, chain);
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
      place(opened.value).frames.at(-1)!,
      opened.value,
      influence.start,
      `${path}.props.effector`,
    );
    if (!site.success) return withContactWarnings(site, { warnings });
    warnings.push(...(site.warnings ?? []));
    offset = site.value;
  }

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
  const turn: ReturnType<typeof AutoMovieCoreMotionChain.prepareAim> =
    AutoMovieCoreMotionChain.prepareAim({
      chain: chain.links,
      axis: props.axis,
      ...(offset === undefined ? {} : { offset }),
      solver: {
        iterations: AutoMovieCoreMotionChain.AIM_ITERATIONS,
        tolerance: AutoMovieCoreMotionChain.AIM_TOLERANCE,
      },
    });
  const write: ReturnType<typeof prepareHumanChainWrite> =
    prepareHumanChainWrite(body, chain);
  const full: number = influence.start + influence.rise;
  const back: number = influence.end - influence.fall;
  const fitted: { time: number; posture: IAutoMovieMotionHumanPosture }[] = [];
  for (const time of back > full ? [full, back] : [full]) {
    const under: ReturnType<typeof beneath> = beneath(time);
    if (!under.success) return withContactWarnings(under, { warnings });
    warnings.push(...(under.warnings ?? []));
    const goal: ReturnType<typeof readTarget> = frozen ?? readTarget(time);
    if (!goal.success) return withContactWarnings(goal, { warnings });
    if (frozen === undefined) warnings.push(...(goal.warnings ?? []));
    const placed: IHumanChainPlaced = place(under.value);
    const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.multiply(
        placed.frames.at(-1)!.rotation,
        (offset ?? ORIGIN).rotation,
      ),
      props.axis,
    );
    const result: IAutoMovieMotionChain.IAimResult = turn({
      base: placed.base,
      parent: placed.parent,
      target: goal.value.position,
      // A vertical axis turns about the body's left instead of the world's up.
      up: Math.abs(axis.y) > AIM_VERTICAL
        ? AutoMovieCoreQuaternion.rotateVector(
            humanPostureHeading(under.value),
            LEFT,
          )
        : UP,
    });
    if (result.residual > tolerance.value)
      return withContactWarnings(refuseHumanMotion({
        kind: "reach",
        performer: context.subject,
        axis: `${path}.props.target`,
        value: result.residual,
        reason: `at ${time.toFixed(3)} s the chain from ${root} turns the axis no nearer than ${result.residual.toFixed(1)} degrees of the target`,
        fix: "start the chain from a joint nearer the trunk, or turn the body toward the target first",
      }, context.offset + time, goal.value.position), { warnings });
    fitted.push({ time, posture: write(under.value, placed, result.rotations) });
  }

  const window: IHumanTrackKeys = humanInfluenceKeys(influence);
  if (!live)
    return withContactWarnings({ success: true, value: prepareHumanPart({
      tracks: bones.map(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            ...window,
            bone,
            blend: "replace",
            angles: fitted.map(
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

  // No other aim of the action turns this chain from this second.
  const input: string = `aim.${root}.${carrier}.${influence.start}`;
  const aimed: IAutoMovieResult<IAutoMovieMotionHumanPreparedAim, IAutoMovieMotionError, null> =
    prepareHumanAimTrack({
      ...window,
      input,
      bones,
      // An even share of what remains, the last bone all of it.
      weights: bones.map(
        (_bone: AutoMovieHumanoidBone, i: number): number =>
          1 / (bones.length - i),
      ),
      axis: AutoMovieCoreQuaternion.rotateVector(
        (offset ?? ORIGIN).rotation,
        props.axis,
      ),
      ...(offset === undefined ? {} : { point: offset.position }),
    }, context);
  if (!aimed.success) return withContactWarnings(aimed, { warnings });
  return withContactWarnings({ ...aimed, value: prepareHumanPart({
    tracks: [aimed.value],
    inputs: [{
      name: input,
      target: props.target,
      ...(props.delay === undefined ? {} : { delay: props.delay }),
    }],
    defaults: [tolerance.use],
  }) }, { warnings });
}
