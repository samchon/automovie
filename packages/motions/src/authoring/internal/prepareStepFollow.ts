import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { walkClear } from "../../compose/locomotion/walkClear";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { retimeHumanPart } from "../../compose/prepared/retimeHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanEntry } from "../AutoMovieMotionHumanEntry";
import { prepareStepFootwork } from "./prepareStepFootwork";

/**
 * Place the existing native walk on a second actor's translated stance.
 *
 * Like ozz-animation `744eb9d`, `samples/blend/sample_blend.cc`
 * (`UpdateRuntimeParameters`), the tracks use one gait clock. Here the
 * affine clock placement has scale one, preserving the support events.
 */
export function prepareStepFollow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IFollowPartner<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  return prepareStepFollowWindow(context, {
    partner: props.partner,
    anchor: props.anchor,
    start: props.phases.time(props.start),
    end: props.phases.time(props.end),
    delay: 0,
    holdEnd: props.phases.end,
    actionEnd: props.phases.end,
  });
}

/** Read a grounded partner's complete schedule with a follower lag. */
export function prepareStepFollowWindow(
  context: IAutoMovieMotionHumanActionContext,
  props: IFollowWindow,
): IAutoMovieMotionHumanPreparedPart {
  const partner: string = AutoMovieMotionHumanEntry.partner(context, {
    partner: props.partner,
    axis: "partner",
  });
  const anchor: string | undefined = props.anchor;
  if (anchor === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: null,
      reason: `the subject ${partner} alone supplies no placed support schedule`,
      fix: "name the partner's earlier placed action in anchor",
    });
  let placed: IFollowSource;
  try {
    placed = props.source ?? context.action(anchor);
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: anchor,
      reason: error.message,
      fix: "name a partner action placed earlier in the performance",
    });
  }
  return prepareStepFollowSource(
    context, { ...props, anchor }, placed, partner, () => context.performer(partner).body,
  ).place();
}

/** Admit an actor's own native gait before selecting its events or placing it. */
export function prepareNativeStepFollow(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IFollowWindow, "partner" | "anchor" | "source"> & { anchor: string; source: IFollowSource },
): IPreparedStepFollow {
  return prepareStepFollowSource(context, props, props.source, context.subject, () => context.body);
}

/** Certify source tracks without depending on how the source was selected. */
function prepareStepFollowSource(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IFollowWindow, "partner" | "anchor"> & { anchor: string },
  placed: IFollowSource,
  subject: string,
  body: () => IAutoMovieMotionHumanBody,
): IPreparedStepFollow {
  const { anchor } = props;
  const filmStart: number = context.offset + props.start;
  const filmEnd: number = props.end === undefined ? placed.end : context.offset + props.end;
  const start: number = props.start + props.delay;
  const end: number = (props.end ?? filmEnd - context.offset) + props.delay;
  AutoMovieMotionHumanRefusal.Bound.above("end", end, start, "s");
  if (placed.subject !== subject || filmStart < placed.entryTime || filmEnd > placed.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: anchor,
      reason: `${anchor} places ${placed.subject} from ${placed.entryTime} to ${placed.end} film s, and ${subject} is needed from ${filmStart} to ${filmEnd} film s`,
      fix: "name the partner's earlier action that plays throughout the following window",
    });
  prepareStepFootwork.admitStepGround(context);
  const { motion }: IFollowSource = placed;
  const active: readonly IAutoMovieMotionHumanPreparedTrack[] =
    motion.tracks.filter(({ start, end }): boolean =>
      placed.offset + start < filmEnd && placed.offset + end > filmStart,
    );
  const root = active.filter((track) => track.type === "root").at(-1);
  const feet: readonly IAutoMovieMotionHumanPreparedContact[] =
    motion.contacts.filter(({ part, start, end }): boolean =>
      (part === "leftFoot" || part === "rightFoot") &&
      placed.offset + start * motion.end <= filmEnd &&
      placed.offset + end * motion.end > filmStart,
    );
  function refuse(reason: string): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "anchor",
      value: anchor,
      reason: `${anchor} cannot carry ${context.subject}'s following stance: ${reason}`,
      fix: "use fixed ground support or a complete native straight walk with a matching entry",
    });
  }
  if (
    root?.type !== "root" || placed.offset + root.start > filmStart ||
    placed.offset + root.end < filmEnd ||
    root.blend === "add" || root.input !== undefined ||
    root.mask !== undefined || root.weight !== undefined || motion.physical || motion.overlay ||
    context.carrier !== undefined || motion.limits.length > 0 ||
    active.some((track): boolean =>
      track.type === "posture" || track.type === "goals" ||
      (track.type === "aim" && track.chain.some(({ bone }): boolean =>
        ["trunk", "leftLeg", "rightLeg"].includes(motionHumanChannel(bone)),
      )) ||
      (track.type === "level" && ["trunk", "leftLeg", "rightLeg"].includes(motionHumanChannel(track.bone))) ||
      (track.type === "joint" && motionHumanChannel(track.bone) === "trunk" &&
        (track.angles.times.length !== 1 || track.blend !== "replace" ||
          track.weight !== undefined || track.mask !== undefined ||
          placed.offset + track.start > filmStart || placed.offset + track.end < filmEnd)),
    )
  )
    return refuse("the root and bearing channels are not a fixed world-space schedule");
  if (feet.some(({ support, kind, material, inHand }): boolean =>
    support.kind !== "ground" || (support.height ?? 0) !== 0 ||
    kind !== "plant" || material !== undefined || inHand !== undefined,
  ))
    return refuse("the foot plants are not on the level world floor");
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  for (const side of sides) {
    const support = AutoMovieMotionHumanEntry.support(context, `${side}Foot`);
    if (support?.support.kind !== "ground" || (support.support.height ?? 0) !== 0)
      return refuse("the follower needs two plants on the level world floor");
  }
  const legs = active.filter(
    (track) => track.type === "limb" && (track.limb === "leftLeg" || track.limb === "rightLeg"),
  );
  if (root.position.times.length === 1 && root.rotation.times.length === 1) {
    if (props.end === undefined && filmEnd < context.offset + props.holdEnd)
      return refuse("the stationary action does not cover the linked hold");
    if (legs.length !== 0 || active.some((track): boolean =>
      track.type === "joint" && motionHumanChannel(track.bone).endsWith("Leg") &&
      (track.angles.times.length !== 1 || track.weight !== undefined || track.mask !== undefined),
    ) || sides.some((side): boolean => !feet.some((contact): boolean =>
      contact.part === `${side}Foot` &&
      placed.offset + contact.start * motion.end <= filmStart &&
      placed.offset + contact.end * motion.end >= filmEnd,
    )))
      return refuse("the stationary root does not have two fixed foot plants for the window");
    return { events: [], place: () => prepareHumanPart({}) };
  }
  function refuseWindow(lastPlant: number): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: props.holdEnd,
      feasible: { kind: "range", minimum: lastPlant, maximum: null, unit: "s" },
      reason: `the delayed follow ends at ${lastPlant} action s`,
      fix: "keep the contact through the final delayed foot plant",
    });
  }
  if (props.source === undefined && end > props.holdEnd) refuseWindow(end);
  if (placed.offset + root.start !== filmStart ||
      placed.offset + motion.end !== filmEnd ||
      motion.ends?.kind !== "standing" || body() !== context.body)
    return refuse("walking needs the same prepared body and the complete uncut gait");

  const swings: readonly IAutoMovieMotionEvent[] = motion.events
    .filter(({ name, time }): boolean => /^(left|right)(ToeOff|HeelStrike)\d+$/.test(name) &&
      time >= root.start && time <= motion.end)
    .sort((a, b): number => a.time - b.time);
  if (swings.length < 4 || swings.length % 2 !== 0 || swings[0]!.time !== root.start)
    return refuse("a complete sequence of walking toe-offs and heel strikes is required");
  if (props.source !== undefined) {
    const lastPlant: number = placed.offset + swings.at(-1)!.time + props.delay - context.offset;
    if (lastPlant > props.holdEnd) refuseWindow(lastPlant);
  }

  const readRoot = prepareReadPreparedVector(root.position);
  const first: IAutoMovieVector3 = readRoot(root.start);
  const last: IAutoMovieVector3 = readRoot(motion.end);
  const heading: IAutoMovieQuaternion = humanPostureHeading(context.entry.posture);
  const forward: IAutoMovieVector3 = AutoMovieEngineVector3.fromHeading(context.entry.posture.yaw);
  const { REFINEMENT, REFINEMENT_ANGLE } = AutoMovieEngineFilmTolerance;
  const angle: number = REFINEMENT_ANGLE * AutoMovieEngineQuaternion.DEG2RAD;
  const readRotation = prepareReadPreparedRotation(root.rotation);
  if (root.rotation.coefficients.some((value): boolean => value !== 0) ||
      root.rotation.times.some((time): boolean =>
        AutoMovieEngineQuaternion.angle(heading, readRotation(time)) > angle,
      ))
    return refuse("the walk changes heading or differs from the follower's entry heading");
  let progress: number = 0;
  for (let i: number = 0; i < swings.length; i += 2) {
    const lift: IAutoMovieMotionEvent = swings[i]!;
    const land: IAutoMovieMotionEvent = swings[i + 1]!;
    if (!lift.name.includes("ToeOff") || lift.name.replace("ToeOff", "HeelStrike") !== land.name ||
        lift.time >= land.time || (i > 0 && swings[i - 2]!.name.startsWith(lift.name.slice(0, lift.name.indexOf("ToeOff")))))
      return refuse("the foot events do not alternate through a complete walking step");
    const displaced: IAutoMovieVector3 = AutoMovieEngineVector3.horizontal(
      AutoMovieEngineVector3.subtract(readRoot(land.time), first),
    );
    const along: number = AutoMovieEngineVector3.dot(forward, displaced);
    if (along < progress - REFINEMENT ||
        AutoMovieEngineVector3.length(AutoMovieEngineVector3.cross(forward, displaced)) > REFINEMENT)
      return refuse("the heel strikes do not advance on a straight path");
    progress = along;
  }
  if (progress <= REFINEMENT || root.position.times.at(-1)! > swings.at(-1)!.time)
    return refuse("the root does not settle at the last heel strike");
  const across: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
  const stance: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    context.entry.feet.left.ankle, context.entry.feet.right.ankle,
  );
  const halfStance: number = Math.abs(AutoMovieEngineVector3.dot(across, stance)) / 2;
  const { times, degree, coefficients } = root.position;
  const powers: number = degree + 1;
  const centre: number = AutoMovieEngineVector3.dot(across, first);
  // The triangle inequality in unit segment time bounds the entire sway.
  for (let i: number = 0; i + 1 < times.length; ++i) {
    const x: number = i * 3 * powers;
    const z: number = x + 2 * powers;
    const span: number = times[i + 1]! - times[i]!;
    let lateral: number = Math.abs(
      across.x * coefficients[x]! + across.z * coefficients[z]! - centre,
    );
    for (let p: number = 1; p <= degree; ++p)
      lateral += Math.abs(
        across.x * coefficients[x + p]! + across.z * coefficients[z + p]!,
      ) * span ** p;
    if (lateral > halfStance + REFINEMENT)
      return refuse("the root leaves its straight walking corridor between heel strikes");
  }
  const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(context.entry.posture.root, first);
  if (Math.abs(shift.y) > REFINEMENT)
    return refuse("the entry root height differs from the walk's opening root height");

  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [root];
  if (legs.length !== sides.length)
    return refuse("the walk needs one native world-space track for each leg");
  for (const side of sides) {
    const leg = legs.find((track) => track.type === "limb" && track.limb === `${side}Leg`);
    const toe = active.filter((track) => track.type === "joint" && track.bone === `${side}Toes`).at(-1);
    if (leg?.type !== "limb" || leg.on !== undefined || leg.input !== undefined ||
        leg.inputFollow !== undefined || leg.weight !== undefined || leg.mask !== undefined ||
        leg.start !== root.start || leg.end !== motion.end ||
        toe?.type !== "joint" || toe.blend === "add" || toe.start !== root.start ||
        toe.end !== motion.end || toe.weight !== undefined || toe.mask !== undefined ||
        !feet.some(({ part, end }): boolean => part === `${side}Foot` && end === 1))
      return refuse(`the ${side} foot lacks a full native gait track and final plant`);
    if (active.slice(active.indexOf(leg) + 1).some((track): boolean =>
      track.type === "joint" && track !== toe && motionHumanChannel(track.bone) === leg.limb,
    ))
      return refuse(`another joint track overwrites the ${side} leg`);
    const entered = context.entry.feet[side];
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      prepareReadPreparedVector(leg.position)(root.start), shift,
    );
    if (AutoMovieEngineVector3.distance(entered.ankle, ankle) > REFINEMENT ||
        AutoMovieEngineQuaternion.angle(entered.rotation, prepareReadPreparedRotation(leg.rotation)(root.start)) > angle)
      return refuse(`the ${side} foot does not enter on the corresponding footprint`);
    tracks.push(leg, toe);
  }
  walkClear({ ...context, params: { to: AutoMovieEngineVector3.add(last, shift) } });

  const rootStart: number = root.start;
  return { events: swings, place };

  function place(): IAutoMovieMotionHumanPreparedPart {
    const placedPart: IAutoMovieMotionHumanPreparedPart = retimeHumanPart(
      prepareHumanPart({ tracks, events: swings, contacts: feet, ends: { kind: "standing" } }),
      { offset: start - rootStart, scale: 1, sourceEnd: motion.end, targetEnd: props.actionEnd },
    );
    const delta: readonly number[] = [shift.x, shift.y, shift.z];
    return {
      ...placedPart,
      tracks: placedPart.tracks.map((track): IAutoMovieMotionHumanPreparedTrack => {
        if (track.type !== "root" && track.type !== "limb") return { ...track, start, end: props.actionEnd };
        const powers: number = track.position.degree + 1;
        // A constant translation changes the constant coefficient of each axis.
        return {
          ...track,
          start,
          end: props.actionEnd,
          position: {
            ...track.position,
            coefficients: track.position.coefficients.map((value, i): number =>
              i % powers === 0 ? value + delta[(i / powers) % 3]! : value,
            ),
          },
        };
      }),
      contacts: placedPart.contacts.map((contact, i): IAutoMovieMotionHumanPreparedContact => ({
        ...contact,
        start: Math.max(start / props.actionEnd, contact.start),
        end: feet[i]!.end === 1 ? 1 : contact.end,
      })),
    };
  }
}

/** Native source seconds and a placement that builds the translated part. */
interface IPreparedStepFollow {
  events: readonly IAutoMovieMotionEvent[];
  place(): IAutoMovieMotionHumanPreparedPart;
}

/** Source seconds on the follower's unshifted clock and playback bounds. */
interface IFollowWindow {
  partner: string;
  anchor: string | undefined;
  start: number;
  end?: number;
  delay: number;
  holdEnd: number;
  actionEnd: number;
  source?: IFollowSource;
}

/** The placement fields needed to authorize one prepared leading walk. */
type IFollowSource = Pick<
  IAutoMovieMotionHumanPlacedAction,
  "subject" | "motion" | "offset" | "entryTime" | "end"
>;
