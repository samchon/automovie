import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { prepareFitHumanLimbKey } from "../../internal/prepared-tracks/prepareFitHumanLimbKey";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { radiansHumanCurve } from "../../internal/prepared-tracks/radiansHumanCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareLayPreparedLimb } from "../../internal/prepared-track-sampling/prepareLayPreparedLimb";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandShape } from "../../internal/hand-kinematics/presets/HumanHandShape";
import { humanAuditModelSegments } from "../../internal/collider-audit/humanAuditModelSegments";
import {
  prepareAlignHumanHandSurface,
} from "../../internal/hand-kinematics/prepareAlignHumanHandSurface";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import {
  preparePlaceHumanHandSurface,
} from "../../internal/hand-placement/preparePlaceHumanHandSurface";
import { prepareStrikingRegion } from "../../internal/striking-body/prepareStrikingRegion";
import { prepareTouchPartnerRest } from "../../internal/partner-contact/prepareTouchPartnerRest";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";

/**
 * Prepare a rear embrace on a fixed partner's displayed chest. Use the neutral
 * `embraceFromBehind` convention of an inward-facing flat palm and its
 * existing partition of the partner's audited colliders. The ordinary
 * limb track prepares the swivel at the flank and chest before playback.
 */
export function prepareHumanReachWrap<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IWrap<Instant>,
  maximum: number,
  margin: IAutoMovieMotionHumanDefault.IUse,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  const { phases, sides, partner } = props;
  const duration: number = phases.end;
  const contact: number = phases.time(props.time);
  const release: number =
    props.end === undefined ? duration : phases.time(props.end);
  if (!(0 < contact && contact < release && release <= duration))
    throw unsupported("time", { contact, release, duration },
      "the embrace needs time to approach and a positive contact window",
      "put the contact after the start and the release after contact within the action");
  if (sides.length !== 1)
    throw unsupported("sides", sides,
      "a two-arm wrap needs a shared fit for the hands and forearms",
      "name one wrapping arm");
  const side: AutoMovieHumanSide = sides[0]!;
  if ((props.hands ?? "rest") !== "rest")
    throw unsupported("hands", props.hands, "a clasp needs a shared two-hand closing trajectory",
      "choose resting palms");
  if ((props.height ?? "chest") !== "chest")
    throw unsupported("height", props.height, "this wrap takes its palm contacts from the chest",
      "use chest height");
  if (props.from === "front")
    throw unsupported("from", props.from, "the prepared flank route is for an embrace from behind",
      "stage the actor behind the partner");
  const gap: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.clearance === undefined
      ? AutoMovieMotionHumanDefaults.number(context, {
          key: "clearance.partner",
        })
      : undefined;
  const clearance: number = props.clearance ?? gap!.value;
  if (!(clearance >= 0))
    throw unsupported("clearance", clearance, "the extra gap is a nonnegative distance",
      "give the gap in metres at or above zero");
  if (clearance >= maximum)
    throw unreachable(partner, clearance, "the requested gap uses the arm's entire reach", maximum);
  const heldProp: string | undefined = entry.holds[side];
  if (heldProp !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "sides",
      value: heldProp,
      reason: `${context.subject}'s ${side} hand holds ${heldProp}`,
      fix: "free that hand before wrapping the arm",
    });

  const other: IAutoMovieMotionHumanPerformerReader = readPartner(
    context,
    partner,
  );
  const segments: readonly AutoMovieHumanoidBone[] = humanAuditModelSegments(
    other.body,
  );
  const chest = other.body.surfaces.regions.sternum.bone;
  const left: boolean = side === "left";
  const region = left ? "chestLeft" : "chestRight";
  const pair = [`${side}UpperArm`, `${side}LowerArm`, `${side}Hand`] as const;
  const requested: readonly AutoMovieHumanoidBone[] = [...new Set([
    ...segments,
    chest,
    pair[0],
    other.body.surfaces.regions[region].bone,
  ])];
  const readBones: (t: number) => IAutoMovieResolvedBones =
    other.prepareBones(requested);
  const bones: IAutoMovieResolvedBones = readBones(context.offset + contact);
  const approach: number = contact / 2;
  const retract: boolean = release < duration;
  const retreat: number = release + (duration - release) / 2;
  for (const time of [
    0,
    approach,
    (contact + release) / 2,
    release,
    ...(retract ? [retreat, duration] : []),
  ]) {
    const next: IAutoMovieResolvedBones = readBones(context.offset + time);
    const moving: boolean = requested.some((bone): boolean => {
      const left = bones[AutoMovieEngineBoneIndex[bone]]!;
      const right = next[AutoMovieEngineBoneIndex[bone]]!;
      return AutoMovieEngineVector3.distance(left.worldPosition, right.worldPosition) >
        AutoMovieEngineFilmTolerance.REFINEMENT ||
        AutoMovieEngineQuaternion.angle(left.worldRotation, right.worldRotation) >
        (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
    });
    if (moving)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: partner,
        reason: `the displayed partner moves at ${time} s of a fixed embrace`,
        fix: "stage a still partner through the approach, hold and withdrawal",
      });
  }
  const chestBone = bones[AutoMovieEngineBoneIndex[chest]]!;
  const front = AutoMovieEngineQuaternion.rotateVector(
    chestBone.worldRotation,
    { x: 0, y: 0, z: 1 },
  );
  const leftward = AutoMovieEngineQuaternion.rotateVector(
    chestBone.worldRotation,
    { x: 1, y: 0, z: 0 },
  );
  if (AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(entry.posture.root, chestBone.worldPosition), front,
  ) >= 0)
    throw unsupported("from", props.from, "the entry is on the partner's front side",
      "stage the actor behind the partner");
  const ownBones: IAutoMovieResolvedBones = body.poseResolution.prepareBones(pair).map(
    entry.pose,
  );
  const assemble = prepareAssembleHumanPosture(body);
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  const trackEnd: number = retract ? duration : Infinity;
  const limb = `${side}Arm` as const;
  const { point, normal } = prepareStrikingRegion(other.body, region)(
    bones,
  );
  const out = AutoMovieEngineVector3.scale(leftward, left ? 1 : -1);
  const palm = HumanHand.prepareOffset(body, side, "palm", "flat")();
  const turn = prepareAlignHumanHandSurface(palm)({
    normal: AutoMovieEngineVector3.scale(normal, -1),
    forward: AutoMovieEngineVector3.scale(out, -1),
  });
  const wrist = preparePlaceHumanHandSurface(palm.point)(point, turn);
  const keep = prepareTouchPartnerRest(other.body, segments, region, body.measure.hand)(bones)();
  const shoulder = ownBones[AutoMovieEngineBoneIndex[pair[0]]]!.worldPosition;
  const arm = bones[AutoMovieEngineBoneIndex[pair[0]]]!.worldPosition;
  const hand = ownBones[AutoMovieEngineBoneIndex[pair[2]]]!;
  const elbow = ownBones[AutoMovieEngineBoneIndex[pair[1]]]!.worldPosition;
  // Take the outer route past the two arm radii at the partner's shoulder.
  const room: number =
    clearance + body.measure.forearmRadius + other.body.measure.upperArmRadius;
  const fromWrist = AutoMovieEngineVector3.subtract(arm, wrist.point);
  const flank = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.addScaled(
      wrist.point,
      out,
      room + Math.max(0, AutoMovieEngineVector3.dot(fromWrist, out)),
    ),
    front,
    Math.min(0, AutoMovieEngineVector3.dot(fromWrist, front)) + room,
  );
  const bend = AutoMovieEngineVector3.addScaled(
    flank,
    out,
    body.measure.forearmRadius,
  );
  for (const target of [flank, wrist.point]) {
    const distance: number = AutoMovieEngineVector3.distance(shoulder, target);
    if (distance > maximum)
      throw unreachable(partner, distance, `the ${side} wrist exceeds its reach margin`, maximum);
  }
  const start: IHumanLimbKey["goal"] = {
    point: hand.worldPosition,
    rotation: hand.worldRotation,
    bend: elbow,
  };
  const route: IHumanLimbKey["goal"] = {
    point: flank,
    rotation: hand.worldRotation,
    bend,
    reach: "exact",
    clear: [...keep.clear, ...keep.rests],
    clearance,
  };
  const held: IHumanLimbKey["goal"] = {
    ...wrist,
    bend,
    reach: "exact",
    contact: palm.point,
    ...keep,
    clearance,
  };
  const fit = prepareFitHumanLimbKey({
    body,
    limb,
    command: "AutoMovieMotionHumanReach.wrap",
    ...(context.work === undefined ? {} : { work: context.work }),
  });
  // Fit each distinct stationary pose once. The hold and withdrawal reuse
  // those exact wrist positions and swivel branches in reverse clock order.
  function stop(time: number, goal: IHumanLimbKey["goal"], index: number) {
    const seed = fit(
      {
        type: "stop",
        time,
        goal,
        pose: entry.pose,
        ...(goal === held ? { retainFittedWrist: true } : {}),
      },
      index,
    );
    return {
      point: seed.wrist?.position ?? goal.point,
      rotation: seed.wrist?.rotation ?? goal.rotation,
      swivel: seed.swivel,
      twist: seed.twist ?? 0,
    };
  }
  let track: IAutoMovieMotionHumanPreparedLimb;
  try {
    const open = stop(0, start, 0);
    const around = stop(approach, route, 1);
    const settled = stop(contact, held, 2);
    const keys = [
      { time: 0, ...open },
      { time: approach, ...around },
      { time: contact, ...settled },
      { time: release, ...settled },
      ...(retract ? [{ time: retreat, ...around }, { time: duration, ...open }] : []),
    ];
    track = {
      type: "limb",
      limb,
      start: 0,
      end: trackEnd,
      position: prepareHumanCurve({
        type: "vector",
        keys: keys.map(({ time, point }) => ({ type: "stop", time, value: point })),
      }),
      rotation: prepareHumanCurve({
        type: "rotation",
        keys: keys.map(({ time, rotation }) => ({ type: "stop", time, value: rotation })),
      }),
      swivel: radiansHumanCurve(prepareHumanCurve({
        type: "scalar", angle: true,
        keys: keys.map(({ time, swivel }) => ({ type: "stop", time, value: swivel })),
      })),
      twist: radiansHumanCurve(prepareHumanCurve({
        type: "scalar",
        keys: keys.map(({ time, twist }) => ({ type: "stop", time, value: twist })),
      })),
    };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach") throw error;
    throw unreachable(
      partner,
      error.value,
      `the ${side} arm cannot follow the flank route: ${error.reason}`,
    );
  }
  const fingers = HumanHandShape(side, "flat");
  const laid = prepareLayPreparedLimb(body, track)(contact, [], entry.posture);
  const display = assemble({
    ...laid,
    joints: { ...laid.joints, ...fingers },
  }).pose;
  const readPalm = HumanHand.preparePoint(body, side, "palm", "flat");
  const displayed = body.poseResolution.prepareBones(HumanHand.frameBones(body, side, "palm")).map(
    display,
  );
  const distance: number = AutoMovieEngineVector3.distance(
    readPalm(displayed),
    point,
  );
  if (distance > AutoMovieEngineFilmTolerance.SITE)
    throw unreachable(partner, distance, `the displayed ${side} palm misses its chest site`, AutoMovieEngineFilmTolerance.SITE);
  tracks.push(track);
  for (const [bone, angles] of Object.entries(fingers))
    tracks.push(prepareHumanJointTrack({
      start: 0, end: trackEnd, bone: bone as AutoMovieHumanoidBone, blend: "replace",
      angles: [{ type: "stop", time: contact, value: { x: angles![0], y: angles![1], z: angles![2] } }],
      weight: [
        { type: "stop", time: 0, value: 0 },
        { type: "stop", time: approach, value: 1 },
        { type: "stop", time: release, value: 1 },
        ...(retract ? [{ type: "stop" as const, time: duration, value: 0 }] : []),
      ],
    }));
  const contactWindow: IAutoMovieMotionHumanContactWindow = {
    part: left ? "leftHand" : "rightHand",
    region: left ? "palmLeft" : "palmRight",
    kind: "bear",
    load: 0,
    start: contact / duration,
    end: release / duration,
    support: { kind: "person", type: "region", subject: partner, region },
  };
  return prepareHumanPart({
    tracks,
    contacts: [contactWindow],
    events: [{ name: props.time, time: contact }],
    defaults: gap === undefined ? [margin] : [gap.use, margin],
  });
}

/* Resolve the distinct participant through the occurrence's prepared reader. */
function readPartner(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPerformerReader {
  if (subject !== context.subject)
    try {
      return context.performer(subject);
    } catch (error) {
      if (error instanceof AutoMovieMotionHumanRefusal && error.kind !== "participant") throw error;
    }
  throw new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: "partner",
    value: subject,
    reason: "a rear embrace needs a distinct placed partner",
    fix: "name and stage another performer before preparing the wrap",
  });
}

/* Report the specific input that falls outside the prepared wrap. */
function unsupported(axis: string, value: unknown, reason: string, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix,
  });
}

/* Locate a failed flank or palm fit at the partner the caller can move. */
function unreachable(partner: string, value: unknown, reason: string, maximum?: number): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "partner",
    value,
    ...(maximum === undefined ? {} : { feasible: { kind: "range", minimum: 0, maximum, unit: "m" } }),
    reason: `${partner}: ${reason}`,
    fix: "stage the partner nearer with enough room round their flank",
  });
}
