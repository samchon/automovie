import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";
import { prepareGripGoals } from "../human-action/prepareGripGoals";
import { gripFrame } from "../human-custody/gripFrame";
import { gripFreedom } from "../human-custody/gripFreedom";
import type { IArmTrack } from "../human-custody/IArmTrack";
import type { ICustodyAction } from "../human-custody/ICustodyAction";
import type { IGripWindow } from "../human-custody/IGripWindow";
import type { IHold } from "../human-custody/IHold";
import { prepareApproach } from "../human-custody/prepareApproach";
import { prepareHeldStages } from "../human-custody/prepareHeldStages";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { regripEntered } from "../human-custody/regripEntered";
import { selectGrip } from "../human-custody/selectGrip";
import { stagedSpans } from "../human-custody/stagedSpans";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IWearRequest } from "./IWearRequest";
import type { IWearTransfer } from "./IWearTransfer";
import { prepareWearPath } from "./prepareWearPath";
import { prepareWearSeat } from "./prepareWearSeat";
import { prepareWearTie } from "./prepareWearTie";
import { turnWearSeat } from "./turnWearSeat";
import { wearContactPart } from "./wearContactPart";
import { wearDistances } from "./wearDistances";
import { wearFrame } from "./wearFrame";

const { share } = Sampling.prepareMinimumJerk();

/**
 * Prepare how a hand seats a rigid wearable on its wearer, and how it lifts one
 * off and puts it back.
 *
 * The path of the prop is stated and the hand is where it holds the prop. The
 * wearer carries the seated prop, so from the seating to the release the hand
 * goes along with that bone.
 */
export function prepareWearTransfer(
  context: IGoalContext,
  row: Reader.IAction,
  part: IWearRequest,
  custody: readonly Reader.ICustody[],
  held?: ReadonlyMap<string, IHold>,
): IAutoMovieResult<IWearTransfer, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { side, stages } = part.props;
  const { rigs, props, base, terminal } = context;
  const place = part.type === "custodyPlace" ? part.props : part.props.place;
  const prop = part.type === "custodyPlace" ? part.props.prop : part.props.target.entity;
  const declaration = prop === undefined ? undefined : context.declarations.get(prop);
  if (prop === undefined || !declaration || declaration.soft || declaration.tracks?.length ||
      declaration.fixed || declaration.mounted || declaration.mate || place?.target.type !== "wear")
    return motionFailure("motion.dressing", "service", prop ?? null, "a rigid wearable prop",
      "A moving mechanism, fixed attachment or textile cannot use a rigid wear transfer.");
  if (place.freedom && place.freedom !== "preferred" && place.freedom.type !== "fixed")
    return motionFailure("motion.dressing", "service", prop, "a rigid seat with no additional constraint",
      "The attachment needs an additional orientation solve.");
  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start = part.props.start === undefined ? row.entry : times.get(part.props.start);
  const close = part.type === "gripOn" ? times.get(part.props.time) : start;
  const time = part.type === "custodyPlace" ? times.get(part.props.time) :
    part.props.release === undefined ? undefined : times.get(part.props.release);
  const release = part.type === "custodyPlace" && part.props.holdEnd !== undefined
    ? times.get(part.props.holdEnd) : time;
  const end = part.type === "custodyPlace" ? times.get(part.props.end) :
    part.props.back === undefined ? release : times.get(part.props.back);
  if (start === undefined || close === undefined || time === undefined || release === undefined || end === undefined ||
      row.interval.start > start || start > close || close >= time || time > release ||
      release > end || end > row.interval.end || end > terminal ||
      (part.type === "gripOn" && (close === start || (part.props.back !== undefined && end === release))))
    return motionFailure("motion.dressing", "timing", prop, "ordered reach, grip, seating, release and return",
      "The dressing clock is incomplete, reversed or outside the action.");
  const socket = side === "left" ? "gripLeft" : "gripRight";
  const matches = custody.filter((item) => item.prop === prop &&
    item.interval.start <= close && item.interval.end > close);
  const previous = matches[0];
  if (!previous || matches.length !== 1 || previous.moving || previous.interval.end !== terminal ||
      custody.some((item) => item !== previous && item.prop === prop && item.interval.end > close))
    return motionFailure("motion.dressing", "conflict", prop, "one continuing rigid attachment",
      "The prop has no unique attachment or another transfer already uses it.");
  const owner = base(performer, { filmSecond: close });
  if (!owner) return motionFailure("motion.dressing", "reference", performer, "a posed hand at pickup",
    "The placing performer has no entry pose.");
  const distances = wearDistances(part);
  if (!distances.success) return distances;
  const [setback, retreat] = distances.value;
  if (retreat > 0 && end === release) return motionFailure("motion.dressing", "timing", prop,
    "positive withdrawal time", "The requested retreat cannot occur at one instant.");

  const tracks: IArmTrack[] = [];
  const binding: ICustodyAction = {
    row, times, arms: tracks, props, rigs, base,
    moving: (target) => target.type !== "world",
    resolve: (target, _entry, _prop, actor, second) =>
      wearFrame(context, actor, { filmSecond: second }, target, previous),
  };
  const carried: IHold | undefined = part.type === "custodyPlace" ? held?.get(prop) : undefined;
  let entry: Frame;
  // Where the hand is on the prop, before it is settled how it lies there.
  let handle: Frame;
  if (part.type === "gripOn") {
    const p = part.props;
    const site = p.target.type === "site" && props.sites.get(prop)?.get(p.target.site);
    if (!site || p.target.type !== "site" || p.target.along || p.take || p.grip || p.digits ||
        p.offset || p.use || p.elbow || p.beneath || p.recourse?.length || p.carrierRecourse?.length ||
        p.arrive === "moving" || (p.freedom && p.freedom.type !== "fixed") ||
        (p.along !== undefined && p.along !== 0.5))
      return motionFailure("motion.dressing", "service", prop, "a temporary centred grip at a measured handle",
        "The pickup cannot bind a single rigid grip.");
    if (!previous.bone || previous.site !== previous.bone || previous.interval.start > start ||
        custody.some((item) => item.carrier === performer && item.site === socket &&
          item.interval.start < end && item.interval.end > start))
      return motionFailure("motion.dressing", "conflict", prop, "a worn prop and a free hand",
        "The requested pickup is not available throughout the approach.");
    const original = wearFrame(context, owner, { filmSecond: close }, { type: "worn", prop }, previous);
    if (!original.success) return original;
    entry = original.value;
    handle = site;
  } else {
    const p = part.props;
    if (p.support || p.keep || p.through || p.recourse?.length || p.upright !== undefined || p.attitude !== undefined)
      return motionFailure("motion.dressing", "service", prop, "one fixed grip and an independent seat",
        "The placement requires a supporting hand, clearance, recourse or attitude solve.");
    const hand = gripFrame(rigs, owner, side);
    if (!hand || previous.carrier !== performer || previous.site !== socket || previous.bone !== side + "Hand")
      return motionFailure("motion.dressing", "reference", prop, "the named hand holding the prop",
        "The requested hand has no measured grip on this prop.");
    const path = carried?.paths.at(-1);
    if ((path && path.stop > close) || (carried && carried.grips.length !== 1))
      return motionFailure("motion.dressing", "conflict", prop, "one completed carry",
        "Another trajectory or supporting grip still controls the wearable.");
    entry = path ? path.at(close, owner) : Rigid.prepareCompose(hand)(previous.frame);
    handle = Rigid.inverse(previous.frame);
  }

  // A wearable that looks the same from several sides goes on from the hand's own side.
  const affordance = place.via === undefined ? undefined
    : props.participants?.get(prop)?.affordances?.find(({ id }) => id === place.via);
  const declared = affordance?.kind === "handle" ? affordance.symmetry : undefined;
  const symmetry = declared === "round" || carried?.round === true ? "round" : declared === "half" ? "half" : undefined;
  const posed = part.type === "custodyPlace" && symmetry && (!place.freedom || place.freedom === "preferred")
    ? base(performer, { filmSecond: time }) : undefined;
  const shoulder = posed?.bones?.[Index[`${side}UpperArm`]];
  const via: Frame | undefined = place.via === undefined ? undefined : props.sites.get(prop)?.get(place.via);
  const bound = prepareWearSeat(context, performer, previous, place.target, place.via, time, release,
    symmetry && posed && shoulder && place.target.on.type === "site"
      ? (seat) => turnWearSeat(seat, via ? Rigid.prepareLocalPoint(via)(handle.position) : handle.position,
        Rigid.preparePoint(posed.root)(shoulder.worldPosition), symmetry) : undefined);
  if (!bound.success) return bound;
  const seat = bound.value;
  const bearingPart = wearContactPart(rigs.get(seat.carrier)!, seat.bone);
  if (!bearingPart || (seat.carrier === performer &&
      (bearingPart === side + "Hand" || bearingPart === side + "LowerArm" || bearingPart === side + "UpperArm")))
    return motionFailure("motion.dressing", "conflict", seat.bone, "an independent wearer contact",
      "The attachment has no independent bearing part.");
  const seated: Reader.ISubject | undefined = place.bond && base(performer, { filmSecond: time });
  if (place.bond && !seated) return motionFailure("motion.dressing", "reference", performer,
    "a posed performer at seating", "The ends of the tie cannot be measured.", ["bond"]);
  const tie = place.bond && seated ? prepareWearTie({ context, owner: seated, previous, bond: place.bond, seat,
    socket: via?.position ?? V.create(0, 0, 0), time }) : undefined;
  if (tie && !tie.success) return tie;

  let grip: IGripWindow;
  if (part.type === "gripOn") {
    const rig = rigs.get(performer);
    if (!rig?.sites.has(socket)) return motionFailure("motion.dressing", "reference", side,
      "a measured grip on the named hand", "The hand has no registered grip frame.");
    const site: string = part.props.target.type === "site" ? part.props.target.site : "";
    const choice = selectGrip({ context, rig, owner, side, prop, site, handle, middle: true,
      keys: [{ time: close, pose: entry }, { time, pose: seat.landing }] });
    if (!choice.success) return choice;
    grip = { side, site, ...choice.value, start: close, end: release };
  } else if (carried) {
    const taken = regripEntered(context, carried, owner, [{ time, pose: seat.landing }]);
    if (!taken.success) return taken;
    grip = carried.grips[0]!;
    if (taken.value) entry = Rigid.prepareCompose(gripFrame(rigs, owner, side)!)(Rigid.inverse(grip.local));
  } else grip = { side, site: "", local: handle, start: close, end: release };
  const { local } = grip;
  const free = gripFreedom(performer, prop, grip, 1);

  let back: Frame | undefined;
  if (part.type === "gripOn") {
    const approach = prepareApproach(binding, side, start, close, Rigid.prepareCompose(entry)(local), undefined, undefined,
      { free, span: null, on: null });
    if (!approach.success) return approach;
    back = approach.value;
  }
  const path = prepareHeldStages(binding, owner, prop, entry, close, stages);
  if (!path.success) return path;
  const approach: Vector = part.type === "custodyPlace" && part.props.approach
    ? part.props.approach : { x: 0, y: -1, z: 0 };
  if (V.length(approach) !== 1) return motionFailure("motion.dressing", "range", prop,
    "a unit approach in the wear frame", "The approach would change the declared distances.");
  const direction: Vector = Q.rotateVector(seat.destination.rotation, approach);
  const move = prepareWearPath(path.value, time, seat.landing, direction, setback);
  if (!move.success) return move;
  // The last stretch runs along the direction of approach, down to the seat itself.
  const inserted: number = setback > 0 ? path.value.at(-2)!.time : time;
  const exit = time !== release && base(performer, { filmSecond: release, side: "left" });
  const final = time === release ? seat.landing : exit && seat.at({ filmSecond: release, side: "left" }, exit);
  if (!final) return motionFailure("motion.dressing", "reference", seat.carrier,
    "a posed wearer at release", "The final seat cannot be read.");
  const mount: IBodyMount = { performer: seat.carrier, bone: seat.bone };
  tracks.push({
    performer, action, side, start: close, end: release,
    kept: [...part.type === "gripOn" ? [{ start: close, end: close }] : [], ...stagedSpans(stages, times),
      { start: inserted, end: release }],
    // The last stretch leads onto the seat, so the wearer carries it as it carries the seat.
    terms: ({ filmSecond }) => ({ free, span: null, on: filmSecond >= inserted ? mount : null }),
    at(instant, actor) {
      const pose = instant.filmSecond < time ? move.value(instant.filmSecond) : seat.at(instant, actor);
      return pose ? Rigid.prepareCompose(pose)(local) : null;
    },
  });
  if (end > release) {
    const from: Frame = Rigid.prepareCompose(final)(local);
    const returned = back && base(performer, { filmSecond: end, side: "left" });
    if (back && !returned) return motionFailure("motion.dressing", "reference", performer,
      "a return pose", "The hand cannot return to the entered posture.");
    const relative = Q.multiply(final.rotation, Q.inverse(seat.landing.rotation));
    const to: Frame = back && returned ? Rigid.prepareCompose(returned.root)(back) :
      { position: V.subtract(from.position, V.scale(Q.rotateVector(relative, direction), retreat)),
        rotation: from.rotation };
    const withdraw = prepareRigidPath([{ time: release, pose: from }, { time: end, pose: to }])!;
    tracks.push({
      performer, action, side, start: release, end, kept: [{ start: release, end: release }],
      // A hand that draws back keeps the attitude of its hold, and one that goes home gives it up on the way.
      terms: ({ filmSecond }) => ({ span: null, on: filmSecond <= release ? mount : null, free: gripFreedom(performer, prop, grip,
        back ? 1 - share((filmSecond - release) / (end - release)) : 1) }),
      at: (instant) => withdraw(instant.filmSecond),
    });
  }
  const goals = prepareGripGoals(tracks, rigs);
  if (!goals.success) return goals;
  const arms: IGoalTrack[] = goals.value.map((goal): IGoalTrack => goal.start !== close ? goal : {
    ...goal, held: prop,
    at(instant, actor) {
      const result = goal.at(instant, actor);
      return result.success && !result.value ? motionFailure("motion.dressing", "reference", seat.carrier,
        "a posed wearer throughout the hold", "The attachment lost its carrier.") : result;
    },
  });
  const on = place.target.on;
  const region = on.type === "site" && Object.hasOwn(K.HUMANOID_SURFACE_REGION_TABLE, on.site)
    ? on.site as AutoMovieHumanoidRegion : undefined;
  return { success: true, value: {
    previous, arms, tie: tie?.value,
    pickup: part.type === "gripOn" ? { grip, custody: { prop, carrier: performer, site: socket,
      bone: side === "left" ? "leftHand" : "rightHand", moving: false, frame: Rigid.inverse(local),
      interval: { start: close, end: release } } } : undefined,
    worn: { prop, carrier: seat.carrier, site: seat.bone, bone: seat.bone, moving: false,
      frame: seat.frame, interval: { start: release, end: terminal } },
    bearing: { performer: seat.carrier, action, counterpart: prop, part: bearingPart, region,
      start: time, end: terminal, kind: "bear", load: 0,
      support: { kind: "prop", subject: prop, point: place.via } },
  } };
}
