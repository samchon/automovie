import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";
import { prepareGripGoals } from "../human-action/prepareGripGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import { gripFrame } from "../human-custody/gripFrame";
import { gripFreedom } from "../human-custody/gripFreedom";
import { gripMount } from "../human-custody/gripMount";
import type { IArmTrack } from "../human-custody/IArmTrack";
import type { IGripWindow } from "../human-custody/IGripWindow";
import type { IHold } from "../human-custody/IHold";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { regripEntered } from "../human-custody/regripEntered";
import { selectGrip } from "../human-custody/selectGrip";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IWearTransfer } from "./IWearTransfer";
import { measureOverHeadClearance } from "./measureOverHeadClearance";
import { prepareWearSeat } from "./prepareWearSeat";
import { wearContactPart } from "./wearContactPart";
import { wearFrame } from "./wearFrame";

type OverHeadPart = Extract<IHumanAction.Part, { type: "reachOverHead" }>;

const { share } = Sampling.prepareMinimumJerk();

/**
 * Prepare how one or two hands lift a wearable over a head and seat it: a shell on
 * the crown, a neck loop on the nape.
 *
 * The prop goes from where it is held to clear of the crown and down onto its
 * seat. The first hand carries it, the other keeps its place on it. From above
 * the crown on, the wearer carries the way as it carries the seat.
 */
export function prepareOverHead(
  context: IGoalContext,
  row: Reader.IAction,
  part: OverHeadPart,
  custody: readonly Reader.ICustody[],
  held?: ReadonlyMap<string, IHold>,
): IAutoMovieResult<IWearTransfer, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { rigs, props, base, terminal } = context;
  const p = part.props;
  const isNeckLoop: boolean = "type" in p && p.type === "neckLoop";
  const prop: string = p.prop;
  const wearSite: string = "type" in p ? "wear" : p.wear;
  const direction = "type" in p ? "on" : (p.direction ?? "on");
  const wearerId: string = p.partner ?? performer;

  const declaration = context.declarations.get(prop);
  if (!declaration || declaration.soft || declaration.tracks?.length ||
      declaration.fixed || declaration.mounted || declaration.mate)
    return motionFailure("motion.dressing", "service", prop, "a rigid wearable prop",
      "An overhead transfer requires a rigid wearable prop.", ["prop"]);

  const times = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start: number = row.entry;
  const lifted = times.get(p.times.lifted);
  const placed = times.get(p.times.placed);
  const release = times.get(p.times.release);
  const end: number = row.interval.end;
  if (lifted === undefined || placed === undefined || release === undefined ||
      row.interval.start > start || start >= lifted || lifted >= placed ||
      placed > release || release > end || end > terminal)
    return motionFailure("motion.dressing", "timing", prop,
      "strictly ordered start, lifted, placed and release instants",
      "The overhead dressing clock is incomplete, collapsed or outside the action.", ["times"]);

  const matches = custody.filter((item) => item.prop === prop &&
    item.interval.start <= start && item.interval.end > start);
  const previous = matches[0];
  if (!previous || matches.length !== 1 || previous.moving || previous.interval.end !== terminal ||
      custody.some((item) => item !== previous && item.prop === prop && item.interval.end > start))
    return motionFailure("motion.dressing", "conflict", prop, "one continuing rigid attachment",
      "The overhead wearable lacks unique custody at entry.", ["prop"]);
  if (direction !== "on") return motionFailure("motion.dressing", "service", prop, "an overhead donning transfer",
    "Overhead shell removal requires an explicit doffing target.", ["prop"]);

  const owner = base(performer, { filmSecond: start });
  if (!owner) return motionFailure("motion.dressing", "reference", performer, "a posed actor at entry",
    "The dresser has no entry pose.", ["prop"]);

  // The hands that hold the prop at entry, the one that carries it first.
  const carried: IHold | undefined = held?.get(prop);
  const own: boolean = carried !== undefined && carried.performer === performer && carried.grips.length > 0;
  let grips: readonly IGripWindow[] = own ? carried!.grips.filter((grip) => grip.start <= start && grip.end > start)
    : previous.carrier === performer && (previous.site === "gripLeft" || previous.site === "gripRight")
      ? [{ side: previous.site === "gripLeft" ? "left" : "right", site: wearSite, local: Rigid.inverse(previous.frame),
        start: previous.interval.start, end: release }] : [];
  if (!grips.length) return motionFailure("motion.dressing", "reference", prop,
    "one or two hands holding the wearable at entry",
    "The overhead wearable is not held by the dresser at entry.", ["prop"]);
  const stated: AutoMovieHumanSide | undefined = "type" in p ? p.side : undefined;
  if (stated && !grips.some(({ side }) => side === stated))
    return motionFailure("motion.dressing", "conflict", prop, `the loop in the ${stated} hand at entry`,
      "The hand that is to hold the loop at entry does not hold it.", ["side"]);
  const hand: Frame | null = gripFrame(rigs, owner, grips[0]!.side);
  if (!hand) return motionFailure("motion.dressing", "reference", performer, "a measured grip socket at entry",
    "The holding hand lacks a measured grip frame.", ["prop"]);

  // Where the prop goes: clear of the crown, then down onto the crown or the nape.
  const targetSite = isNeckLoop ? "nape" : "crown";
  const bound = prepareWearSeat(context, performer, previous,
    { type: "wear", on: { type: "site", entity: wearerId, site: targetSite } }, wearSite, placed, release);
  if (!bound.success) return bound;
  const seat = bound.value;
  const above = base(performer, { filmSecond: lifted });
  if (!above) return motionFailure("motion.dressing", "reference", performer, "a posed actor at the lifted apex",
    "The dresser has no pose at the lifted instant.", ["times", "lifted"]);
  const crown = wearFrame(context, above, { filmSecond: lifted }, { type: "site", entity: wearerId, site: "crown" }, previous);
  if (!crown.success) return crown;
  const upAxis = V.normalize(Q.rotateVector(crown.value.rotation, { x: 0, y: 1, z: 0 }));
  const clearance: number | null = measureOverHeadClearance(props, prop, wearSite, seat.landing, upAxis);
  if (clearance === null) return motionFailure("motion.dressing", "reference", prop, "a measured solid of the wearable",
    "Without a solid nothing says how high the wearable clears the crown.", ["prop"]);
  const local: Frame | undefined = props.sites.get(prop)?.get(wearSite);
  const apex: Frame = {
    position: V.addScaled(crown.value.position, upAxis, clearance),
    rotation: local ? Q.multiply(seat.landing.rotation, local.rotation) : seat.landing.rotation,
  };
  const liftedPose: Frame = local ? Rigid.prepareParent(local)(apex) : apex;

  // A prop that was in the hand from the start is held as this lift wants it.
  const keys = [{ time: lifted, pose: liftedPose }, { time: placed, pose: seat.landing }];
  if (own) {
    const taken = regripEntered(context, carried!, owner, keys);
    if (!taken.success) return taken;
    if (taken.value) grips = [carried!.grips[0]!];
  }
  const lead: IGripWindow = grips[0]!;
  const course = carried?.paths.at(-1);
  const entry: Frame = course && course.stop <= start ? course.at(start, owner)
    : Rigid.prepareCompose(hand)(Rigid.inverse(lead.local));
  const move = prepareRigidPath([{ time: start, pose: entry }, ...keys]);
  if (!move) return motionFailure("motion.dressing", "timing", prop, "strictly ordered overhead key poses",
    "Could not construct the overhead lifting and seating trajectory.", ["times"]);

  const wearerRig = rigs.get(seat.carrier);
  const bearingPart = wearerRig ? wearContactPart(wearerRig, seat.bone) : undefined;
  if (!bearingPart) return motionFailure("motion.dressing", "conflict", seat.bone, "an independent wearer contact part",
    "The overhead wear bone has no bearing contact part.", ["prop"]);
  const letting: Reader.IInstant = { filmSecond: release, side: "left" };
  const exit = base(performer, letting);
  const final: Frame | undefined = placed === release ? seat.landing : exit && seat.at(letting, exit);
  if (!final) return motionFailure("motion.dressing", "reference", seat.carrier, "a posed wearer at release",
    "The seated wearable frame cannot be read at release.", ["times", "release"]);

  // The free hand takes the other handle of a neck loop that comes in one hand.
  let joining: IGripWindow | undefined;
  if (isNeckLoop && grips.length === 1) {
    const side: AutoMovieHumanSide = lead.side === "right" ? "left" : "right";
    const site: string = side === "left" ? "holdLeft" : "holdRight";
    const handle: Frame | undefined = props.sites.get(prop)?.get(site);
    const socket = side === "left" ? "gripLeft" : "gripRight";
    const rig = rigs.get(performer);
    const busy: boolean = custody.some((item) => item.carrier === performer && item.site === socket &&
      item.interval.start < end && item.interval.end > start);
    if (handle && !busy && rig && gripFrame(rigs, owner, side)) {
      const choice = selectGrip({ context, rig, owner: above, side, prop, site, handle, keys, middle: true });
      if (!choice.success) return choice;
      joining = { side, site, ...choice.value, start: lifted, end: release };
    }
  }

  const mount: IBodyMount = { performer: seat.carrier, bone: seat.bone };
  const tracks: IArmTrack[] = [];
  for (const grip of joining ? [...grips, joining] : grips) {
    const { side } = grip;
    const free = gripFreedom(performer, prop, grip, 1);
    if (grip === lead) tracks.push({
      performer, action, side, start, end: release, kept: [{ start: lifted, end: release }],
      terms: ({ filmSecond }) => ({ free, span: null, on: filmSecond >= lifted ? mount : null }),
      at(instant, actor) {
        const pose = instant.filmSecond < placed ? move(instant.filmSecond) : seat.at(instant, actor);
        return pose ? Rigid.prepareCompose(pose)(grip.local) : null;
      },
    });
    else {
      const offset: Frame = Rigid.prepareRelative(lead.local)(grip.local);
      const from: Frame = gripFrame(rigs, owner, side)!;
      const arrival: number = grip === joining ? lifted : start;
      tracks.push({
        performer, action, side, start, end: release, follows: lead.side, kept: [{ start: arrival, end: release }],
        base: (instant) => base(performer, instant),
        terms: ({ filmSecond }) => filmSecond < arrival ? null : { free, span: null, on: gripMount(performer, prop, lead) },
        at({ filmSecond }, posed) {
          const carrying = gripFrame(rigs, posed, lead.side);
          const there = carrying && Rigid.prepareCompose(carrying)(offset);
          if (!there || filmSecond >= arrival) return there;
          const u: number = share((filmSecond - start) / (arrival - start));
          return { position: V.prepareLerp(from.position, there.position)(u),
            rotation: Q.prepareSlerp(from.rotation, there.rotation)(u) };
        },
      });
    }
    const home = end > release ? base(performer, { filmSecond: end, side: "left" }) : undefined;
    const rest: Frame | null = home ? gripFrame(rigs, home, side) : null;
    if (!rest) continue;
    const withdraw = prepareRigidPath([{ time: release, pose: Rigid.prepareCompose(final)(grip.local) }, { time: end, pose: rest }])!;
    tracks.push({
      performer, action, side, start: release, end, kept: [{ start: release, end: release }],
      terms: ({ filmSecond }) => ({ span: null, on: filmSecond <= release ? mount : null,
        free: gripFreedom(performer, prop, grip, 1 - share((filmSecond - release) / (end - release))) }),
      at: (instant) => withdraw(instant.filmSecond),
    });
  }

  const goals = prepareGripGoals(tracks, rigs);
  if (!goals.success) return goals;
  const arms: IGoalTrack[] = goals.value.map((goal): IGoalTrack => goal.start !== start ? goal : {
    ...goal, held: prop,
    at(instant, actor) {
      const result = goal.at(instant, actor);
      return result.success && !result.value ? motionFailure("motion.dressing", "reference", seat.carrier,
        "a posed wearer throughout the overhead placement", "The overhead attachment lost its carrier.") : result;
    },
  });
  return { success: true, value: {
    previous, arms,
    joining: joining && { performer, action, part: `${joining.side}Hand`, kind: "grip", counterpart: prop,
      start: lifted, end: release, support: { kind: "prop", subject: prop, point: joining.site, carries: false } },
    worn: { prop, carrier: seat.carrier, site: seat.bone, bone: seat.bone, moving: false,
      frame: seat.frame, interval: { start: release, end: terminal } },
    bearing: { performer: seat.carrier, action, counterpart: prop, part: bearingPart, region: targetSite,
      start: placed, end: terminal, kind: "bear", load: 0,
      support: { kind: "prop", subject: prop, point: wearSite } },
  } };
}
