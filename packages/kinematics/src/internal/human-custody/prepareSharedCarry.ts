import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { gripFrame } from "./gripFrame";
import { gripFreedom } from "./gripFreedom";
import { heldFrame } from "./heldFrame";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IGripWindow } from "./IGripWindow";
import type { IHold } from "./IHold";
import type { ISharedCarryRole } from "./ISharedCarryRole";
import { prepareApproach } from "./prepareApproach";
import { prepareRigidPath } from "./prepareRigidPath";
import { regripEntered } from "./regripEntered";
import { selectGrip } from "./selectGrip";

/** What the rounding of a few rigid products may change in metres or radians, a nanometre. */
const ROUNDING: number = 1e-9;

/**
 * Whether two statements name one place.
 *
 * @param measured Whether either one went through the frame of a body or a prop,
 *   whose products round. Numbers in the world have to be equal.
 */
function same(a: Frame, b: Frame, measured: boolean): boolean {
  return (measured ? V.distance(a.position, b.position) <= ROUNDING : V.equals(a.position, b.position)) &&
    Q.angle(a.rotation, b.rotation) <= ROUNDING;
}

/** Blend two rigid places. */
function blend(a: Frame, b: Frame, share: number): Frame {
  return { position: V.prepareLerp(a.position, b.position)(share), rotation: Q.prepareSlerp(a.rotation, b.rotation)(share) };
}

/**
 * Carry one load by several hands along one path in the world.
 *
 * Every hand comes to its handle, holds it over its own window, and returns to
 * its own pose. The load is attached to the first listed hand that still holds
 * it, and passes to another one when that hand opens.
 *
 * @param state.roles Each performer's statement of the carry, the asking one's first.
 * @param state.hold The hold that the load already has, if any.
 * @param state.rest Where the load lies otherwise.
 * @param state.history The holds so far. The new ones are added.
 * @param state.custody The attachments so far. The new ones are added.
 * @param state.interval The performance.
 * @returns When the first hand takes the load, the hold that outlasts the carry,
 *   and where the load is left once every hand has opened.
 */
export function prepareSharedCarry(context: ICustodyAction, state: {
  readonly roles: readonly ISharedCarryRole[];
  readonly hold: IHold | undefined;
  readonly rest: Frame;
  readonly history: IHold[];
  readonly custody: Reader.ICustody[];
  readonly interval: IAutoMovieMotionInterval;
}): IAutoMovieResult<{
  readonly from: number;
  readonly hold: IHold | null;
  readonly left: { readonly start: number; readonly pose: Frame } | null;
}, IAutoMovieCompilerFinding, null> {
  const { props, rigs, row, base, arms } = context;
  const { roles, hold, rest, history, custody, interval } = state;
  const { prop, holders, approach } = roles[0]!.part.props;
  const load = props.declarations.find((item) => item.id === prop);
  if (!load || load.fixed || load.soft || load.worn || load.mate || load.tracks?.length)
    return motionFailure("motion.custody", "service", prop, "an independent rigid load",
      "The shared load is fixed, soft or moved by something else.");
  const rows = new Map(roles.map((role) => [role.row.performer, role.row]));
  const terminal: number = interval.end;

  // The clock of every hand, as each performer states it.
  let windows: IAutoMovieMotionInterval[] = [];
  for (const [index, { row: own, part }] of roles.entries()) {
    const times = new Map(own.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    const { holders: peers, path, recourse } = part.props;
    if (part.props.approach !== approach || peers.length !== holders.length || peers.some((peer, i) => {
      const grip = holders[i]!;
      return (peer.subject ?? own.performer) !== (grip.subject ?? row.performer) || peer.site !== grip.site ||
        peer.side !== grip.side || peer.along !== grip.along || peer.freedom?.type !== grip.freedom?.type;
    })) return motionFailure("motion.custody", "conflict", prop, "matching grips on every holder",
      "The carriers need the same grip list.");
    if (recourse?.length || peers.some(({ freedom }) => freedom && freedom.type !== "fixed"))
      return motionFailure("motion.custody", "service", prop, "fixed grips on one stated path",
        "The shared path needs a changing grasp or another way out.");
    const stated: IAutoMovieMotionInterval[] = [];
    for (const [i, { subject, start, end }] of peers.entries()) {
      const holder = rows.get(subject ?? own.performer)!;
      const first = path[0] && times.get(path[0].time);
      const from = start === undefined ? approach === "together" ? first : holder.entry : times.get(start);
      const until = end === undefined ? terminal : times.get(end);
      if (from === undefined || until === undefined || from < holder.entry || from > holder.interval.end ||
          from >= until || (end !== undefined && until > holder.interval.end))
        return motionFailure("motion.custody", "timing", start ?? end ?? prop, "an ordered grip window inside the action",
          "The hand has no bound closing and opening.", ["holders", i]);
      if (approach === "together" && from !== first)
        return motionFailure("motion.custody", "conflict", prop, "simultaneous closure on the first key",
          "The hands must meet the load together.", ["holders", i, "start"]);
      stated.push({ start: from, end: until });
    }
    if (!index) windows = stated;
    else if (stated.some(({ start, end }, i) => start !== windows[i]!.start || end !== windows[i]!.end))
      return motionFailure("motion.custody", "conflict", prop, "one clock for every hand",
        "The carriers state different closings or openings.");
  }
  const from: number = Math.min(...windows.map(({ start }) => start));
  const carrier = hold && base(hold.performer, { filmSecond: from });
  const entry: Frame | null | undefined = hold ? carrier && heldFrame(hold, carrier, from, rigs) : rest;
  if (!entry) return motionFailure("motion.custody", "reference", prop, "the load as it is taken over",
    "The entered hold has no measured frame.");

  // The way of the load, as each performer states it.
  let keys: IFrameKey[] = [];
  const measured = new Set<number>();
  for (const [index, { row: own, part }] of roles.entries()) {
    const times = new Map(own.instants.map(({ name, filmSecond }) => [name, filmSecond]));
    const { frame, path, orientation } = part.props;
    if (!path.length || (index && path.length !== keys.length))
      return motionFailure("motion.custody", "conflict", prop, "identical load paths", "The key counts differ.");
    const stated: IFrameKey[] = [];
    for (const [i, key] of path.entries()) {
      const time = times.get(key.time);
      if (time === undefined || time < own.entry || time > own.interval.end || (i && time <= stated[i - 1]!.time))
        return motionFailure("motion.custody", "parameter", key.time, "strictly increasing load instants",
          "The shared path has a missing or collapsed interval.", ["path", i, "time"]);
      if (key.against) return motionFailure("motion.custody", "service", prop, "rigid keys",
        "A shared key requires a separate contact frame.", ["path", i]);
      let pose: Frame;
      if (frame.type === "world" && !("type" in key.pose)) pose = Rigid.prepareCompose(frame.transform)(key.pose);
      else {
        measured.add(i);
        const owner = base(own.performer, { filmSecond: time });
        if (!owner) return motionFailure("motion.custody", "reference", key.time, "a performer at the key",
          "The path frame cannot be read.", ["path", i]);
        const read = context.resolve("type" in key.pose ? key.pose : frame, entry, prop, owner, time);
        if (!read.success) return read;
        pose = "type" in key.pose ? read.value : Rigid.prepareCompose(read.value)(key.pose);
      }
      // Rounding of unit quaternions is all that may tilt a level key.
      if (orientation === "upright" && Math.hypot(pose.rotation.x, pose.rotation.z) > ROUNDING)
        return motionFailure("motion.custody", "conflict", prop, "a level load", "The key tilts an upright load.", ["path", i]);
      if (index && (time !== keys[i]!.time || !same(pose, keys[i]!.pose, measured.has(i))))
        return motionFailure("motion.custody", "conflict", prop, "one continuous world trajectory",
          "The key contradicts another carrier.", ["path", i]);
      stated.push({ time, pose });
    }
    if (!index) keys = stated;
  }
  const first: IFrameKey = keys[0]!;
  // A held load may still be brought to the first key, a resting one waits there.
  if (hold && first.time > from) {
    const regripped = regripEntered(context, hold, carrier!, keys);
    if (!regripped.success) return regripped;
    keys = [{ time: from, pose: heldFrame(hold, carrier!, from, rigs)! }, ...keys];
  } else if (!same(first.pose, entry, !!hold || measured.has(0)))
    return motionFailure("motion.custody", "conflict", prop, "one continuous world trajectory",
      "The first key is not where the load is.", ["path", 0]);
  else keys = [{ time: first.time, pose: entry }, ...keys.slice(1)];
  const read = prepareRigidPath(keys)!;

  // The load is never in the air on its own.
  let covered: number = from;
  for (const window of [...windows].sort((a, b) => a.start - b.start)) {
    if (window.start > covered) return motionFailure("motion.custody", "conflict", prop, "a hand on the load throughout",
      `Nobody holds the load from ${covered} s to ${window.start} s.`);
    covered = Math.max(covered, window.end);
  }
  if (from > keys[0]!.time || covered < keys.at(-1)!.time)
    return motionFailure("motion.custody", "conflict", prop, "a hand on the load throughout",
      "The path moves the load before the first hand closes or after the last one opens.");

  const entered = history.flatMap((prior) => prior.prop !== prop ? [] :
    prior.grips.filter((grip) => grip.end > from).map((grip) => ({ prior, grip })));
  for (const { prior, grip } of entered) {
    const i: number = holders.findIndex((holder) => (holder.subject ?? row.performer) === prior.performer &&
      holder.side === grip.side && holder.site === grip.site);
    if (i < 0 || windows[i]!.start !== rows.get(prior.performer)!.entry)
      return motionFailure("motion.custody", "conflict", prop, "every hand that already holds the load",
        `The ${grip.side} hand of ${prior.performer} holds the load and the path does not go on with it.`);
    if (grip.start > windows[i]!.start || prior.requiredUntil > windows[i]!.start ||
        (prior.paths.at(-1)?.stop ?? -Infinity) > windows[i]!.start)
      return motionFailure("motion.custody", "conflict", prop, "a finished move before the shared one",
        "An earlier move of the load is still going.");
  }

  const taken: IGripWindow[] = [];
  for (const [i, holder] of holders.entries()) {
    const { side, site, along } = holder;
    const performer: string = holder.subject ?? row.performer;
    const { start, end } = windows[i]!;
    const own = rows.get(performer)!;
    const rig = rigs.get(performer);
    const hand = rig?.sites.get(side === "left" ? "gripLeft" : "gripRight");
    const owner = base(performer, { filmSecond: start });
    const raw = props.sites.get(prop)?.get(site);
    if (!raw) return motionFailure("motion.custody", "affordance", site, "a measured grip on the load",
      "The holder has no such station.", ["holders", i, "site"]);
    if (!rig || !hand || hand.bone !== side + "Hand" || !owner)
      return motionFailure("motion.custody", "reference", performer, "a posed grip socket",
        "The carrier has no entered hand.", ["holders", i]);
    const handle = props.participants?.get(prop)?.affordances?.find((a) => a.id === site);
    if (along !== undefined && handle?.length !== undefined && handle.length > 0 &&
        Math.abs(along) > handle.length / 2) {
      return motionFailure("motion.custody", "range", along,
        `an along offset within [-${(handle.length / 2).toFixed(3)}, ${(handle.length / 2).toFixed(3)}] m on ${site}`,
        "The requested along offset lies beyond the site's declared length.", ["holders", i, "along"],
        {
          termination: "infeasible",
          witness: {
            task: `sharedCarry:${site}:along`,
            measured: Math.abs(along),
            bound: handle.length / 2,
            unit: "m",
            signedSlack: handle.length / 2 - Math.abs(along),
          },
        });
    }
    for (const [j, other] of holders.slice(0, i).entries()) {
      if (other.site !== site || windows[j]!.end <= start || windows[j]!.start >= end) continue;
      const otherAlong = other.along;
      if (along === undefined && otherAlong === undefined) {
        return motionFailure("motion.custody", "conflict", site, "a distinct free hand and station",
          "The hand or station is already occupied.", ["holders", i],
          { termination: "infeasible", witness: { task: `sharedCarry:${site}` } });
      }
      const otherRig = rigs.get(other.subject ?? row.performer);
      const myBreadth = rig.measures?.get("handBreadth");
      const otherBreadth = otherRig?.measures?.get("handBreadth");
      if ((rig.human && (myBreadth === undefined || myBreadth <= 0)) ||
          (otherRig?.human && (otherBreadth === undefined || otherBreadth <= 0))) {
        return motionFailure("motion.custody", "reference", performer,
          "measured handBreadth on carriers sharing a bar site",
          "Cannot verify hand separation along a shared bar site without measured hand breadth.",
          ["holders", i, "along"],
          { termination: "missingEvidence", witness: { task: `sharedCarry:${site}:handBreadth` } });
      }
      const requiredSep = Math.max(myBreadth ?? 0, otherBreadth ?? 0);
      const separation = Math.abs((along ?? 0) - (otherAlong ?? 0));
      if (requiredSep > 0 ? separation < requiredSep : separation <= 0) {
        return motionFailure("motion.custody", "conflict", site,
          `hands separated by at least ${requiredSep.toFixed(3)} m along ${site}`,
          `Shared bar holders on ${site} overlap (separation ${separation.toFixed(3)} m < ${requiredSep.toFixed(3)} m).`,
          ["holders", i, "along"],
          {
            termination: "infeasible",
            witness: {
              task: `sharedCarry:${site}:separation`,
              measured: separation,
              bound: requiredSep,
              unit: "m",
              signedSlack: separation - requiredSep,
            },
          });
      }
    }
    const goesOn = entered.find(({ prior, grip }) => prior.performer === performer && grip.side === side);
    if (holders.slice(0, i).some((other) => (other.subject ?? row.performer) === performer && other.side === side) ||
        history.some((prior) => prior.performer === performer &&
          prior.grips.some((grip) => grip !== goesOn?.grip && grip.side === side && grip.end > own.entry)))
      return motionFailure("motion.custody", "conflict", site, "a distinct free hand and station",
        "The hand or station is already occupied.", ["holders", i]);
    if (goesOn) {
      const { local, free, since, start: opened } = goesOn.grip;
      const at: number = Rigid.prepareRelative(raw)(local).position.x;
      if (along !== undefined && Math.abs(at - along) > ROUNDING)
        return motionFailure("motion.custody", "conflict", along, `the hand where it already holds ${site}`,
          `The hand holds the site ${at} m along it and does not slide.`, ["holders", i, "along"]);
      taken.push({ side, site, local, free, since: since ?? opened, start, end });
      continue;
    }
    if (start === own.entry && start > interval.start)
      return motionFailure("motion.custody", "reference", prop, "a hand on the load, or time to reach it",
        "The hand holds the load as the action enters, and nothing has brought it there.", ["holders", i, "start"]);
    const stationed: Frame = along !== undefined && along !== 0
      ? Rigid.prepareCompose(raw)({ position: { x: along, y: 0, z: 0 }, rotation: Q.identity() })
      : raw;
    const held: readonly IFrameKey[] = [{ time: start, pose: read(start) },
      ...keys.filter(({ time }) => time > start && time <= end)];
    const chosen = !holder.freedom && handle?.kind === "handle"
      ? selectGrip({ context, rig, owner, side, prop, site, handle: stationed, keys: held, middle: along !== undefined })
      : { success: true as const, value: { local: stationed } };
    if (!chosen.success) return chosen;
    taken.push({ side, site, ...chosen.value, start, end });
  }

  // The earlier windows end where the shared ones begin.
  for (const { prior, grip } of entered) {
    grip.end = rows.get(prior.performer)!.entry;
    const attached = custody[prior.index]!;
    if (attached.interval.end > from) custody[prior.index] = { ...attached, interval: { start: attached.interval.start, end: from } };
  }
  const reused: IHold | undefined = hold && custody[hold.index]!.interval.start >= from &&
    hold.grips.every((grip) => grip.start >= grip.end) ? hold : undefined;
  if (reused) history.splice(history.indexOf(reused), 1);
  const attachments: number[] = [];
  let last: number = 0;
  for (let cursor: number = from; cursor < covered; cursor = windows[last]!.end) {
    last = windows.findIndex(({ start, end }) => start <= cursor && cursor < end);
    const { side, local, end } = taken[last]!;
    // A hold that began at this very instant gives its place in the list to the shared one.
    const index: number = cursor === from && reused ? reused.index : custody.length;
    attachments[last] = index;
    custody[index] = { prop, carrier: holders[last]!.subject ?? row.performer, site: side === "left" ? "gripLeft" : "gripRight",
      bone: `${side}Hand`, frame: Rigid.inverse(local), interval: { start: cursor, end }, moving: false };
  }

  const { share } = Sampling.prepareMinimumJerk();
  const holds: IHold[] = [];
  for (const [i, grip] of taken.entries()) {
    const performer: string = holders[i]!.subject ?? row.performer;
    const own = rows.get(performer)!;
    const { side, start, end, local } = grip;
    const { action, entry: enters, interval: { end: leaves } } = own;
    const goal = (second: number): Frame => Rigid.prepareCompose(read(second))(local);
    const free = (amount: number) => ({ free: gripFreedom(performer, prop, grip, amount), span: null, on: null });
    if (start > enters && keys[0]!.time >= start) {
      const reached = prepareApproach({ ...context, row: own }, side, enters, start, goal(start),
        base(performer, { filmSecond: start }), undefined, free(1));
      if (!reached.success) return reached;
    } else if (start > enters) {
      const opening = base(performer, { filmSecond: enters });
      const rested = opening && gripFrame(rigs, opening, side);
      if (!rested) return motionFailure("motion.custody", "reference", side, "a measured grip on the entered hand",
        "The hand has no posed grip frame.", ["holders", i]);
      arms.push({ performer, action, side, start: enters, end: start, kept: [{ start, end: start }],
        terms: ({ filmSecond }) => filmSecond < start ? null : free(1),
        at: ({ filmSecond }) => blend(rested, goal(filmSecond), share((filmSecond - enters) / (start - enters))) });
    }
    if (end < leaves) {
      const closing = base(performer, { filmSecond: leaves, side: "left" });
      const rested = closing && gripFrame(rigs, closing, side);
      if (!rested) return motionFailure("motion.custody", "reference", side, "a return posture",
        "The hand has no exit frame.", ["holders", i]);
      const back = (second: number): number => share((second - end) / (leaves - end));
      arms.push({ performer, action, side, start: end, end: leaves, kept: [{ start: end, end }],
        terms: ({ filmSecond }) => free(1 - back(filmSecond)),
        at: ({ filmSecond }) => blend(goal(filmSecond), rested, back(filmSecond)) });
    }
    // The carriers meet on one path of the load, so none of them may leave it.
    holds.push({ index: attachments[i in attachments ? i : last]!, performer, prop, grips: [grip],
      requiredUntil: Math.min(end, leaves),
      paths: [{ action, start, stop: leaves, kept: [{ start, end: Math.min(end, leaves) }], at: (second) => read(second) }] });
  }
  history.push(...holds);
  return { success: true, value: { from, hold: covered < terminal ? null : holds[last]!,
    left: covered < terminal ? { start: covered, pose: read(covered) } : null } };
}
