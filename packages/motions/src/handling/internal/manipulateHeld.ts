import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieBone,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanManipulate,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMoviePose,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../../compose/internal/motionIntervalProgress";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanSegment } from "../../perform/internal/HumanSegment";
import { readHumanDigitBones } from "../../posture/internal/readHumanDigitBones";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareBlendHumanJoint } from "../../posture/internal/blendHumanJoint";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { prepareHumanHeldPoint } from "../../compose/internal/humanHeldPoint";

/*
 * Plan keyed presses by the free thumb of the hand that holds a prop.
 *
 * The carrier keeps the existing rigid hold and finger joints. Each press is
 * fitted once in the holding hand's frame, so the contact moves with the prop
 * as the carrier moves. The thumb returns through its entrance configuration
 * between contacts. This release path assumes the grip leaves the thumb free
 * and its entrance configuration clear of the pressing sites. A site without
 * authored or mechanical travel is pressed on its surface. Omitted times use
 * the average thumb-tap interval of Trudeau et al. (2012), varied by the
 * action's seeded proficiency. Authored times are seconds from the overlay's
 * start. The first press must follow the overlay's entrance fade.
 * Parameter context: The overlay's entry, held prop and ordered contact sites.
 * Returns: A thumb-only plan with one press event per site.
 * When the hand is empty, a site or thumb is absent, the
 * sequence is invalid, or a site is outside the thumb's usable reach.
 */
export function manipulateHeld(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanManipulate.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const side: AutoMovieHumanSide =
    context.entry.holds.left === context.params.prop ? "left" : "right";
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    context.params.prop,
  );
  const prop: IAutoMovieMotionHumanProp = context.prop(held.prop).prop;
  if (
    prop.fixed === true ||
    prop.motion !== undefined ||
    context.entry.from?.plan.contacts.some(
      (window: IAutoMovieMotionHumanContactWindow): boolean =>
        window.part === `${side}Hand` &&
        window.kind === "grip" &&
        window.support.kind === "prop" &&
        window.support.subject === held.prop &&
        window.inHand !== undefined,
    ) === true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: held.prop,
      reason: "the thumb overlay requires a rigid prop offset in the hand",
      fix: "end the prop's independent or in-hand movement before the overlay",
    });
  const contacts: readonly IAutoMovieMotionHumanManipulate.IContact[] =
    context.params.contacts ?? [];
  if (contacts.length === 0 || context.params.text !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "contacts",
      value: contacts.length,
      reason: "a held-prop thumb overlay needs named contact sites",
      fix: "supply the prop's affordance ids as contacts",
    });
  const timed: boolean = contacts[0]!.time !== undefined;
  if (
    contacts.some(
      (contact: IAutoMovieMotionHumanManipulate.IContact): boolean =>
        (contact.time !== undefined) !== timed,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "contacts.at",
      value: timed,
      reason: "explicit press times must be supplied for every contact",
      fix: "give every contact a time or omit every time",
    });

  // The wrist is the local origin. Its three descendants keep the original
  // bind offsets and constraints, so their fit never evaluates another limb.
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const bones: AutoMovieHumanoidBone[] = readHumanDigitBones(side, "Thumb");
  // The three bones of the thumb, named once for both filters below.
  const [metacarpal, proximal, distal]: readonly AutoMovieHumanoidBone[] = bones;
  function isThumb(name: AutoMovieHumanoidBone | undefined): boolean {
    return name === metacarpal || name === proximal || name === distal;
  }
  const chain: IAutoMovieBone[] = context.body.skeleton.bones.filter(
    (bone: IAutoMovieBone): boolean => bone.bone === hand || isThumb(bone.bone),
  );
  const tip: IAutoMovieHumanoidSurfaces.IFrame =
    context.body.surfaces.regions[
      side === "left" ? "thumbTipLeft" : "thumbTipRight"
    ];
  if (chain.length !== bones.length + 1 || tip === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "thumb",
      value: side,
      reason: "the holding thumb needs its joints and fingertip surface",
      fix: "use a rig with a complete thumb on the holding hand",
    });
  const skeleton: IAutoMovieSkeleton = {
    id: context.body.skeleton.id,
    bones: chain.map(
      (bone: IAutoMovieBone): IAutoMovieBone =>
        bone.bone === hand
          ? { ...bone, parent: null, rest: AutoMovieEngineTransform.identity() }
          : bone,
    ),
  };
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton);
  const grip: IAutoMovieVector3 = HumanHand.prepareOffset(
    context.body,
    side,
    "grip",
  )().point;
  const pointOf: ReturnType<typeof prepareHumanHeldPoint> =
    prepareHumanHeldPoint(held);
  const jitter: ReturnType<typeof HumanSkill.prepareJitter> =
    HumanSkill.prepareJitter(context.skill);
  const fitThumb: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitToTarget> =
    AutoMovieEngineKinematics.prepareFitDigitToTarget({
      skeleton,
      topology,
      bones,
      effector: tip,
      jointAxes: AutoMovieEngineHumanoidJointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    });
  const entry: IAutoMovieJointPose[] = context.entry.pose.joints.filter(
    (joint: IAutoMovieJointPose): boolean => isThumb(joint.bone),
  );
  const rest: IKnot["angles"] = anglesOf(bones, entry);
  const pressTimes: number[] = [];
  const knots: IKnot[] = [{ time: 0, angles: rest }];
  let seed: IAutoMoviePose = {
    skeleton: skeleton.id,
    root: null,
    joints: entry,
  };
  let next: number = HumanSegment.FADE + TAP_INTERVAL;

  for (const [index, contact] of contacts.entries()) {
    const time: number = contact.time ?? next;
    const previous: number | undefined = pressTimes.at(-1);
    if (
      time < HumanSegment.FADE ||
      (previous !== undefined && time <= previous)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "contacts.at",
        value: time,
        reason:
          "press times must follow the entrance fade and increase strictly",
        fix: "use increasing times or use the seeded tap interval",
      });
    if (
      (contact.hand !== undefined && contact.hand !== side) ||
      (contact.digit !== undefined && contact.digit !== "thumb")
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "channel",
        axis: "contacts",
        value: contact.site,
        reason: "the overlay claims only the holding thumb",
        fix: "use the thumb of the hand holding the prop",
      });
    const site: IAutoMovieMotionHumanHeld.IPointResult = pointOf(contact.site);
    const affordance: IAutoMovieAffordance = held.affordances.find(
      (candidate: IAutoMovieAffordance): boolean =>
        candidate.id === contact.site,
    )!;
    if (
      prop.point !== undefined ||
      (prop.articulate !== undefined &&
        (affordance.rides !== undefined ||
          AutoMovieEngineAffordanceArticulation.KINDS.includes(
            affordance.kind,
          )))
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "contacts.site",
        value: contact.site,
        reason: "the held thumb needs a site fixed to the prop frame",
        fix: "target a rigid site or drive the articulation with an operation",
      });
    const depth: number = contact.depth ?? affordance.travel ?? 0;
    if (depth < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "contacts.depth",
        value: depth,
        reason: "the site's travel must be nonnegative",
        fix: "give the site's measured travel in metres",
      });
    const target: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      grip,
      AutoMovieEngineVector3.add(
        site.point,
        AutoMovieEngineVector3.scale(site.direction, -depth),
      ),
    );
    const fit: IAutoMovieFitDigitToTarget.IResult = fitThumb(
      seed,
      target,
      AutoMovieEngineVector3.scale(site.direction, -1),
    );
    if (fit.residual > CONTACT_BOUND)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "contacts.site",
        value: contact.site,
        reason: `the holding thumb misses ${contact.site} by ${(fit.residual * 1000).toFixed(1)} mm`,
        fix: "choose a reachable site or change the prop's grip",
      });

    if (previous !== undefined)
      knots.push({ time: (previous + time) / 2, angles: rest });
    knots.push({ time, angles: anglesOf(bones, fit.joints) });
    pressTimes.push(time);
    seed = { ...seed, joints: fit.joints };
    if (!timed)
      next = time + jitter(context.random(`press${index}`), TAP_INTERVAL);
  }
  const duration: number =
    pressTimes.at(-1)! + TAP_INTERVAL + HumanSegment.FADE;
  knots.push({ time: duration, angles: rest });
  const body: IAutoMovieMotionHumanBody = { ...context.body, skeleton };
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const surrounding: ReturnType<typeof prepareBracket> = prepareBracket(knots);
  const blends: ReturnType<typeof prepareBlendHumanJoint>[] = bones.map(
    (bone: AutoMovieHumanoidBone): ReturnType<typeof prepareBlendHumanJoint> =>
      prepareBlendHumanJoint(body, bone),
  );
  return {
    end: duration,
    events: pressTimes.map(
      (time: number, index: number): IManipulateHeldResult => ({
        name: `press${index + 1}`,
        ratio: time / duration,
      }),
    ),
    contacts: [],
    channels: [`${side}Thumb`],
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const [before, after]: readonly [IKnot, IKnot] = surrounding(t);
      const ratio: number = prepareMotionIntervalProgress(
        before.time,
        after.time,
      )(t);
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      bones.forEach((bone: AutoMovieHumanoidBone, index: number): void => {
        joints[bone] = blends[index]!(
          before.angles[index]!,
          after.angles[index]!,
          ratio,
        );
      });
      return { ...posture, joints, digits: {} };
    },
  };
}

/*
 * Midpoint of the outward and inward tap means, seconds. Trudeau et al. (2012),
 * doi:10.1177/0018720811423660, measured 0.28 s and 0.30 s.
 */
const TAP_INTERVAL: number = (0.28 + 0.3) / 2;

/*
 * Maximum fingertip error, metres, from the keyed-contact specification.
 */
const CONTACT_BOUND: number = 0.002;
/*
 * One sampled configuration of the three thumb joints.
 */
interface IKnot {
  /*
   * Time from the overlay's start, seconds.
   */
  time: number;

  /*
   * Clinical angles in the same joint order as the isolated thumb rig.
   */
  angles: readonly (readonly [number, number, number])[];
}

/*
 * The record of `IManipulateHeldResult`'s site.
 */
type IManipulateHeldResult = { name: string; ratio: number };

/*
 * Read the samples in rig order, with absent joints using their rest
 * articulation.
 */
function anglesOf(
  bones: readonly AutoMovieHumanoidBone[],
  joints: readonly IAutoMovieJointPose[],
): IKnot["angles"] {
  return bones.map(
    (bone: AutoMovieHumanoidBone): readonly [number, number, number] => {
      const angle: IAutoMovieJointPose | undefined = joints.find(
        (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
      );
      return [angle?.flexion ?? 0, angle?.abduction ?? 0, angle?.twist ?? 0];
    },
  );
}

/*
 * The adjacent knots surrounding a second, using the end pair beyond the path.
 */
function prepareBracket(
  knots: readonly IKnot[],
): (t: number) => readonly [IKnot, IKnot] {
  const segmentAt: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      knots.length,
      (index: number): number => knots[index]!.time,
      "next",
    );
  return (t: number): readonly [IKnot, IKnot] => {
    const first: number = segmentAt(t);
    return [knots[first]!, knots[first + 1]!];
  };
}
