import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionHumanPartSupport as Support,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IBearing } from "./IBearing";
import type { ISupportInput } from "./ISupportInput";
import { sameAttitude } from "./sameAttitude";
import { supportSite } from "./supportSite";

export function supportWindows(
  input: ISupportInput,
  props: Support<string>["props"],
  coupled = false,
): IAutoMovieResult<IWindows, IAutoMovieCompilerFinding, null> {
  const { row, times, end } = input;
  const start = row.interval.start;
  const fail = (
    field: string,
    reason: string,
    index?: number,
    kind = "timing",
  ) =>
    motionFailure(
      "motion.support",
      kind,
      row.action,
      "ordered supports covering each non-flight interval",
      reason,
      index === undefined ? ["props", field] : ["props", field, index],
    );
  const flights: IWindows["flights"] = [];
  const bearings: IBearing[] = [];
  const boundaries = new Set([start, end]);
  if (props.selfContacts?.length)
    return fail("selfContacts", "A relative contact needs a second body-local fit.", undefined, "service");
  let previous = start;
  for (const [i, flight] of (props.flights ?? []).entries()) {
    const a = times.get(flight.start), b = times.get(flight.end);
    if (
      a === undefined ||
      b === undefined ||
      !(previous < a &&
      a < b &&
      b < end)
    )
      return fail("flights", "A flight needs a distinct push and absorption.", i);
    flights.push({ start: a, end: b });
    boundaries.add(a).add(b);
    previous = b;
  }
  const windows: Base.ISupportContact<string>[] = [];
  let first = end;
  if (props.stances) {
    if (!props.stances.length)
      return fail("stances", "Missing initial stance.");
    previous = -Infinity;
    for (const [i, stance] of props.stances.entries()) {
      const time = times.get(stance.time);
      if (
        time === undefined ||
        !(time >= start &&
        time > previous &&
        time <= end)
      )
        return fail("stances", "Stance instants must strictly increase.", i);
      first = Math.min(first, time);
      previous = time;
      for (const contact of stance.contacts)
        windows.push({ ...contact, start: stance.time, end: props.stances[i + 1]?.time });
    }
  } else {
    for (const window of props.contacts) windows.push(window);
    if (!windows.length) return fail("contacts", "No bearing was declared.");
  }
  for (const [i, contact] of windows.entries()) {
    const { effector, target, lift } = contact;
    const a = contact.start === undefined ? start : times.get(contact.start);
    const b = contact.end === undefined ? end : times.get(contact.end);
    if (
      a === undefined ||
      b === undefined ||
      !(start <= a &&
      a <= b &&
      b <= end)
    )
      return fail("contacts", "Unresolved or reversed contact endpoints.", i);
    if (lift !== undefined && !(lift >= 0 && lift <= Number.MAX_VALUE))
      return fail("contacts", "Invalid transfer height.", i, "range");
    const site = supportSite(effector, !!input.crossing);
    const pivot = coupled && contact.kind === "pivot" && effector.type === "foot" &&
      (effector.point === "heel" || effector.point === "ball");
    if (!site || (effector.type === "knee" && !coupled) ||
        contact.strideFor !== undefined || contact.load || contact.friction !== undefined ||
        (contact.kind && contact.kind !== "bear" && !pivot))
      return fail("contacts", "The requested effector or physical constraint needs another support law.", i, "service");
    if (!input.rig.sites.has(site))
      return fail("contacts", "Missing measured site " + site + ".", i, "reference");
    const placed = target && input.station(target);
    if (target && !placed)
      return fail("contacts", "Missing stationary target for " + site + ".", i, "service");
    const item: IBearing = { site, start: a, end: b, lift, ...placed,
      ...(pivot ? { pivot: true } : {}),
      ...(effector.type === "foot" ? { part: `${effector.side}Foot` as const, limb: `${effector.side}Leg` as const }
        : effector.type === "hand" ? { part: `${effector.side}Hand` as const, limb: `${effector.side}Arm` as const,
          region: effector.side === "left" ? "palmLeft" as const : "palmRight" as const }
        : effector.type === "knee" ? { part: `${effector.side}LowerLeg` as const,
          region: effector.side === "left" ? "kneeLeft" as const : "kneeRight" as const }
        : effector.type === "chest" ? { part: "chest" as const, region: "sternum" as const }
        : { part: effector.type === "back" ? "back" as const : "seat" as const }),
    };
    first = Math.min(first, a);
    bearings.push(item);
    if (
      target &&
      "type" in target &&
      target.type === "seat" &&
      target.contacts?.length
    ) {
      const { carrier, footrestPoints, handholdPoints } = target.seat;
      if (!carrier || !placed || !coupled)
        return fail("contacts", "Linked supports need a measured seat on a carrier.", i, "reference");
      for (const link of target.contacts) {
        const { side } = link;
        const grip = link.type === "handhold";
        const point = grip
          ? (handholdPoints?.[side] ?? placed.seat?.handholds?.[side])
          : (footrestPoints?.[side] ?? placed.seat?.footrests?.[side]);
        if (point === undefined) {
          if (!placed.seat)
            return fail("contacts", "Missing seat links on the carrier.", i, "reference");
          continue;
        }
        const station = input.station({
          type: "site",
          entity: carrier,
          site: point,
        });
        const site = (grip ? "grip" : "ball") +
          (side === "left" ? "Left" : "Right");
        if (!station || !input.rig.sites.has(site))
          return fail("contacts", "Missing linked station " + point + " or " + site + ".", i, "reference");
        const on = times.get(link.start), off = link.end === undefined ? b : times.get(link.end);
        if (
          on === undefined ||
          off === undefined ||
          !(start <= on &&
          on < off &&
          off <= b)
        )
          return fail("contacts", "The linked support must end within the seat window.", i);
        bearings.push({
          site,
          start: on,
          end: off,
          grip,
          round: grip && station.round,
          frame: station.frame,
          support: station.support,
          part: grip ? `${side}Hand` : `${side}Foot`,
          limb: grip ? `${side}Arm` : `${side}Leg`,
        });
      }
    }
  }
  if (first > start) {
    const inherited: Reader.IContact[] = [];
    for (const contact of input.entry)
      inherited.push({ ...contact, action: row.action, start, end: first });
    if (!inherited.length && row.entryBase === "standing")
      for (const part of ["leftFoot", "rightFoot"] as const)
        inherited.push({ performer: row.performer, action: row.action, start, end: first,
          part, kind: "plant", counterpart: null, support: { kind: "ground", height: input.root.position.y } });
    if (!inherited.length)
      return fail("contacts", "The opening interval has no entered support.");
    for (const contact of inherited) {
      const { part } = contact;
      if ((part !== "leftFoot" &&
        part !== "rightFoot") || contact.kind !== "plant" ||
          contact.support.kind === "person" || contact.counterpart !== null)
        return fail("contacts", "An entered support needs a fixed foot plant.", undefined, "service");
      const site = part === "leftFoot" ? "soleLeft" : "soleRight";
      if (!input.rig.sites.has(site))
        return fail("contacts", "Missing entered " + site + ".", undefined, "reference");
      bearings.push({
        site,
        start,
        end: first,
        part,
        inherited: contact,
        limb: part === "leftFoot" ? "leftLeg" : "rightLeg",
      });
    }
    boundaries.add(first);
  }
  const runs: IBearing[] = [];
  const last = new Map<string, IBearing>();
  for (const item of bearings.sort((a, b) => a.start - b.start)) {
    const prior = last.get(item.part);
    // Both points constrain the handoff pose. Only the new point stays
    // pinned throughout the following rotation.
    const handoff = prior &&
      prior.end === item.start &&
      prior.site !== item.site &&
      (prior.pivot ||
      item.pivot);
    if (prior && prior.end >= item.start && !handoff) {
      const a = prior.frame, b = item.frame;
      const match = a && b ? V.distance(a.position, b.position) === 0 &&
        sameAttitude(a.rotation, b.rotation) : a === b;
      const p = prior.support, q = item.support;
      if (!match || prior.site !== item.site || prior.pivot !== item.pivot || p?.kind !== q?.kind ||
          (p?.kind === "prop" &&
            q?.kind === "prop" &&
            (p.subject !== q.subject ||
            p.point !== q.point)) ||
          (item.lift !== undefined &&
            prior.lift !== undefined &&
            item.lift !== prior.lift))
        return fail("contacts", "Conflicting targets or lifts for " + item.part + ".", undefined, "parameter");
      prior.end = Math.max(prior.end, item.end);
      prior.lift ??= item.lift;
      continue;
    }
    runs.push(item);
    last.set(item.part, item);
  }
  const changes = new Map<number, number>();
  for (const item of [...runs, ...flights]) {
    boundaries.add(item.start).add(item.end);
    changes.set(item.start, (changes.get(item.start) ?? 0) + 1);
    changes.set(item.end, (changes.get(item.end) ?? 0) - 1);
  }
  const ordered = [...boundaries].sort((a, b) => a - b);
  let count = 0, flight = 0;
  for (const t of ordered) {
    count += changes.get(t) ?? 0;
    if (t < end && !count)
      return fail("contacts", "No support at film second " + t + ".");
    if (flights[flight]?.end === t) ++flight;
    if (flights[flight] && flights[flight]!.start <= t && count !== 1)
      return fail("flights", "A bearing remains open during flight.", flight);
  }
  return {
    success: true,
    value: { bearings: runs, flights, boundaries: ordered },
  };
}

interface IWindows {
  bearings: IBearing[];
  flights: { start: number; end: number }[];
  boundaries: number[];
}
