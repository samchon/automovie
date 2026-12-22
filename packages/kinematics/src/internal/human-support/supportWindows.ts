import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IBearing } from "./IBearing";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportWindows } from "./ISupportWindows";
import { sameAttitude } from "./sameAttitude";
import { supportSite } from "./supportSite";

type Part = Reader.IContact["part"];
type Placed = Pick<IBearing, "part" | "limb" | "region">;

/** Bind the declared bearings to the action's clock and join those that go on. */
export function supportWindows(
  input: ISupportInput,
  props: Omit<Support<string>["props"], "selfContacts">,
): IAutoMovieResult<ISupportWindows, IAutoMovieCompilerFinding, null> {
  const { row, times, end } = input;
  const start: number = row.interval.start;
  function fail(
    field: string, reason: string, index?: number, kind: string = "timing",
  ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.support", kind, row.action, "ordered supports covering each non-flight interval", reason,
      index === undefined ? ["props", field] : ["props", field, index]);
  }
  const flights: { start: number; end: number }[] = [];
  const bearings: IBearing[] = [];
  const boundaries: Set<number> = new Set([start, end]);
  let previous: number = start;
  for (const [i, flight] of (props.flights ?? []).entries()) {
    const a: number | undefined = times.get(flight.start), b: number | undefined = times.get(flight.end);
    if (a === undefined || b === undefined || previous >= a || a >= b || b >= end)
      return fail("flights", "A flight needs a distinct push and absorption.", i);
    flights.push({ start: a, end: b });
    boundaries.add(a).add(b);
    previous = b;
  }
  const windows: Base.ISupportContact<string>[] = [];
  let first: number = end;
  if (props.stances) {
    if (!props.stances.length) return fail("stances", "Missing initial stance.");
    previous = -Infinity;
    for (const [i, stance] of props.stances.entries()) {
      const time: number | undefined = times.get(stance.time);
      if (time === undefined || time < start || time <= previous || time > end)
        return fail("stances", "Stance instants must strictly increase.", i);
      first = Math.min(first, time);
      previous = time;
      for (const contact of stance.contacts)
        windows.push({ ...contact, start: stance.time, end: props.stances[i + 1]?.time });
    }
  } else {
    for (const window of props.contacts ?? []) windows.push(window);
    if (!windows.length) return fail("contacts", "No bearing was declared.");
  }
  for (const [i, contact] of windows.entries()) {
    const { effector, target, lift, heading } = contact;
    const a: number | undefined = contact.start === undefined ? start : times.get(contact.start);
    const b: number | undefined = contact.end === undefined ? end : times.get(contact.end);
    if (a === undefined || b === undefined || start > a || a > b || b > end)
      return fail("contacts", "Unresolved or reversed contact endpoints.", i);
    if (lift !== undefined && lift < 0) return fail("contacts", "Invalid transfer height.", i, "range");
    if (heading !== undefined && !target)
      return fail("contacts", "A heading turns the part about a target's normal, and no target is given.", i, "parameter");
    const apex: number | undefined = contact.apex === undefined ? undefined : times.get(contact.apex);
    if (contact.apex !== undefined && apex === undefined) return fail("contacts", "Unresolved instant of the highest lift.", i);
    const site: string | undefined = supportSite(effector, !!input.crossing);
    const placement: Placed | undefined = placeOf(effector);
    const pivot: boolean = contact.kind === "pivot" && effector.type === "foot" &&
      (effector.point === "heel" || effector.point === "ball");
    if (!site || !placement || contact.strideFor !== undefined || contact.load || contact.friction !== undefined ||
        contact.travel || (contact.kind && contact.kind !== "bear" && !pivot))
      return fail("contacts", "The requested effector or physical constraint needs another support law.", i, "service");
    if (!input.rig.sites.has(site)) return fail("contacts", "Missing measured site " + site + ".", i, "reference");
    const placed: ReturnType<ISupportInput["station"]> = target && input.station(target);
    if (target && !placed) return fail("contacts", "Missing stationary target for " + site + ".", i, "service");
    first = Math.min(first, a);
    bearings.push({ site, start: a, end: b, lift, ...placement, ...(apex !== undefined && { apex }), ...(pivot && { pivot: true }), ...(heading !== undefined && { headed: true }),
      ...(placed && { ...placed, frame: turnFrame(placed.frame, heading) }) });
    if (!target || !("type" in target) || target.type !== "seat" || !target.contacts?.length) continue;
    const { carrier, footrestPoints, handholdPoints } = target.seat;
    if (!carrier || !placed)
      return fail("contacts", "Linked supports need a measured seat on a carrier.", i, "reference");
    for (const link of target.contacts) {
      const { side } = link;
      const grip: boolean = link.type === "handhold";
      const point: string | undefined = grip ? handholdPoints?.[side] ?? placed.seat?.handholds?.[side]
        : footrestPoints?.[side] ?? placed.seat?.footrests?.[side];
      if (point === undefined) {
        if (!placed.seat) return fail("contacts", "Missing seat links on the carrier.", i, "reference");
        continue;
      }
      const station: ReturnType<ISupportInput["station"]> = input.station({ type: "site", entity: carrier, site: point });
      const linked: string = (grip ? "grip" : "ball") + (side === "left" ? "Left" : "Right");
      if (!station || !input.rig.sites.has(linked))
        return fail("contacts", "Missing linked station " + point + " or " + linked + ".", i, "reference");
      const on: number | undefined = times.get(link.start), off: number | undefined = link.end === undefined ? b : times.get(link.end);
      if (on === undefined || off === undefined || start > on || on >= off || off > b)
        return fail("contacts", "The linked support must end within the seat window.", i);
      bearings.push({ site: linked, start: on, end: off, grip, round: grip && station.round,
        frame: station.frame, support: station.support,
        part: grip ? `${side}Hand` : `${side}Foot`, limb: grip ? `${side}Arm` : `${side}Leg` });
    }
  }
  if (first > start) {
    const inherited: Reader.IContact[] = input.entry.filter(({ counterpart }: Reader.IContact): boolean => counterpart === null)
      .map((contact: Reader.IContact): Reader.IContact => ({ ...contact, action: row.action, start, end: first }));
    if (!inherited.length && row.entryBase === "standing")
      for (const part of ["leftFoot", "rightFoot"] as const)
        inherited.push({ performer: row.performer, action: row.action, start, end: first,
          part, kind: "plant", counterpart: null, support: { kind: "ground", height: input.root.position.y } });
    if (!inherited.length) return fail("contacts", "The opening interval has no entered support.");
    for (const contact of inherited) {
      const held: Placed & { site: string } | undefined = enteredOf(contact.part);
      if (!held || !input.rig.sites.has(held.site))
        return fail("contacts", "Missing the measured site of an entered " + contact.part + ".", undefined, "reference");
      bearings.push({ ...held, start, end: first, inherited: contact });
    }
    boundaries.add(first);
  }
  const runs: IBearing[] = [];
  const last: Map<string, IBearing> = new Map();
  for (const item of bearings.sort((a: IBearing, b: IBearing): number => a.start - b.start)) {
    const prior: IBearing | undefined = last.get(item.part);
    if (item.apex !== undefined && (!prior || !item.limb || item.apex <= prior.end || item.apex >= item.start))
      return fail("contacts", "A hand or a foot is lifted most between its last release and its landing.");
    // Both points hold the pose at a handover. Only the new one stays pinned after it.
    const handoff: boolean = prior !== undefined && prior.end === item.start && prior.site !== item.site &&
      (prior.pivot === true || item.pivot === true);
    if (prior && prior.end >= item.start && !handoff) {
      const a: Frame | undefined = prior.frame, b: Frame | undefined = item.frame;
      const match: boolean = a && b ? V.distance(a.position, b.position) === 0 &&
        sameAttitude(a.rotation, b.rotation) : a === b;
      const p = prior.support, q = item.support;
      if (!match || prior.site !== item.site || prior.pivot !== item.pivot || p?.kind !== q?.kind ||
          (p?.kind === "prop" && q?.kind === "prop" && (p.subject !== q.subject || p.point !== q.point)) ||
          (item.lift !== undefined && prior.lift !== undefined && item.lift !== prior.lift))
        return fail("contacts", "Conflicting targets or lifts for " + item.part + ".", undefined, "parameter");
      prior.end = Math.max(prior.end, item.end);
      prior.lift ??= item.lift;
      continue;
    }
    runs.push(item);
    last.set(item.part, item);
  }
  const changes: Map<number, number> = new Map();
  for (const item of [...runs, ...flights]) {
    boundaries.add(item.start).add(item.end);
    changes.set(item.start, (changes.get(item.start) ?? 0) + 1);
    changes.set(item.end, (changes.get(item.end) ?? 0) - 1);
  }
  const ordered: number[] = [...boundaries].sort((a: number, b: number): number => a - b);
  let count: number = 0, flight: number = 0;
  for (const t of ordered) {
    count += changes.get(t) ?? 0;
    if (t < end && !count) return fail("contacts", "No support at film second " + t + ".");
    if (flights[flight]?.end === t) ++flight;
    if (flights[flight] && flights[flight]!.start <= t && count !== 1)
      return fail("flights", "A bearing remains open during flight.", flight);
  }
  return { success: true, value: { bearings: runs, flights, boundaries: ordered } };
}

function placeOf(effector: Base.ISupportEffector): Placed | undefined {
  if (effector.type === "foot") return { part: `${effector.side}Foot`, limb: `${effector.side}Leg` };
  if (effector.type === "hand") return { part: `${effector.side}Hand`, limb: `${effector.side}Arm`,
    region: effector.side === "left" ? "palmLeft" : "palmRight" };
  if (effector.type === "knee")
    return { part: `${effector.side}LowerLeg`, region: effector.side === "left" ? "kneeLeft" : "kneeRight" };
  if (effector.type === "chest") return { part: "chest", region: "sternum" };
  if (effector.type === "back") return { part: "back" };
  return effector.type === "pelvis" ? { part: "seat" } : undefined;
}

function enteredOf(part: Part): Placed & { site: string } | undefined {
  const side: AutoMovieHumanSide = part.startsWith("left") ? "left" : "right";
  const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
  if (part === "leftFoot" || part === "rightFoot") return { part, limb: `${side}Leg`, site: "sole" + suffix };
  if (part === "leftHand" || part === "rightHand")
    return { part, limb: `${side}Arm`, region: `palm${suffix}`, site: "palm" + suffix };
  if (part === "leftLowerLeg" || part === "rightLowerLeg") return { part, region: `knee${suffix}`, site: "knee" + suffix };
  if (part === "chest") return { part, region: "sternum", site: "sternum" };
  return part === "seat" || part === "back" ? { part, site: part } : undefined;
}

/** Turn a landed part about its surface's normal. */
function turnFrame({ position, rotation }: Frame, degrees: number = 0): Frame {
  return { position, rotation: degrees === 0 ? rotation
    : Q.multiply(rotation, Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees)) };
}
