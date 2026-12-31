import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { holdOf } from "../contact-resting/holdOf";
import { holdsPlace } from "../contact-resting/holdsPlace";
import { placesRootAlone } from "../contact-resting/placesRootAlone";
import { holderLink } from "../frame-owners/holderLink";
import { standingFrame } from "../least-work/standingFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import { frameBodies } from "../solve-order/frameBodies";
import { holdsRootWhole } from "../solve-order/holdsRootWhole";
import { approachOf } from "../target-solving/approachOf";
import { isWeighed } from "./isWeighed";

/**
 * The times in which nothing gives the root of a weighed body its place, in order of time.
 *
 * It is so where a body has an open root and nothing gives its place. A thing without joints
 * rests on what bears it unless a rolling contact leaves its travel open.
 * A body that weighs nothing has no such movement and stays where it was.
 *
 * A relation can pin the root for only a part of a section in the same axes. That part, a rolling
 * lead, the movement of a loose body and the stated approach of a thing without joints all take
 * precedence over the mass.
 *
 * What bears the body may change within such a time.
 *
 * @param sections Root sections of this plan with the declared bases applied.
 */
export function findOpenRoots(
  timed: ITimed,
  sections: readonly IRootSection[] = rootSections(timed, true),
): readonly IMovement.ILed[] {
  if (sections.length === 0) return [];
  const { staging, schedule, rolling, requests, holders, reads } = timed;
  let holdersByBody: Map<number, ITimed["holders"][number][]> | undefined;
  const holdersOf = (body: number): readonly ITimed["holders"][number][] => {
    if (holdersByBody === undefined) {
      holdersByBody = new Map();
      for (const held of holders) {
        const heldBody: number = held.body;
        let list: ITimed["holders"][number][] | undefined = holdersByBody.get(
          heldBody,
        );
        if (list === undefined) {
          list = [];
          holdersByBody.set(heldBody, list);
        }
        list.push(held);
      }
    }
    return holdersByBody.get(body) ?? [];
  };
  let drivenByBody: Map<number, IMovement.ILed[]> | undefined;
  const drivenOf = (body: number): readonly IMovement.ILed[] => {
    if (drivenByBody === undefined) {
      drivenByBody = new Map();
      const addDriven = (one: IMovement.ILed): void => {
        let list: IMovement.ILed[] | undefined = drivenByBody!.get(one.body);
        if (list === undefined) {
          list = [];
          drivenByBody!.set(one.body, list);
        }
        list.push(one);
      };
      for (const one of rolling.led) addDriven(one);
      for (const { members } of requests)
        for (const { part, from, to } of members)
          if (part.loose === null)
            addDriven({
              body: part.body,
              interval: {
                start: schedule.seconds[from]!,
                end: schedule.seconds[to]!,
              },
            });
    }
    return drivenByBody.get(body) ?? [];
  };
  let approachCandidatesByBody: Map<number, number[]> | undefined;
  const approachCandidates = (body: number): readonly number[] => {
    if (approachCandidatesByBody === undefined) {
      approachCandidatesByBody = new Map();
      for (let number: number = 0; number < staging.statements.length; ++number) {
        if (staging.statements[number]!.statement.type !== "relation") continue;
        const { may } = reads.statements[number]!;
        if (!may.every(({ coordinates }) => coordinates.length === 0)) continue;
        for (const one of may) {
          if (!one.root) continue;
          let list: number[] | undefined = approachCandidatesByBody.get(one.body);
          if (list === undefined) {
            list = [];
            approachCandidatesByBody.set(one.body, list);
          }
          if (list.at(-1) !== number) list.push(number);
        }
      }
    }
    return approachCandidatesByBody.get(body) ?? [];
  };

  const found: IMovement.ILed[] = [];
  const foundByBodyEnd: Map<number, Map<number, number>> = new Map();
  for (const { body, interval, by } of sections) {
    const { fixed, rig } = staging.bodies[body]!;
    if (by !== "rest" || fixed) continue;
    const isJointed: boolean = rig.links.some(({ count }) => count > 0);
    const free = unanchored(timed, holdersOf(body), interval, isJointed);
    if (free.length === 0) continue;
    const baseDriven: readonly IMovement.ILed[] = drivenOf(body);
    const approaches: readonly IMovement.ILed[] = isJointed
      ? []
      : approachesOf(timed, body, interval.start, approachCandidates(body));
    let left: readonly IAutoMovieMotionInterval[] = free;
    for (const one of baseDriven) left = without(left, one);
    for (const one of approaches) left = without(left, one);
    if (!left.length || !isWeighed(rig, rig.mass === null ? timed.passes.weighRig?.(rig).masses : undefined))
      continue;
    for (const { start, end } of left) {
      let byEnd: Map<number, number> | undefined = foundByBodyEnd.get(body);
      const before: number | undefined = byEnd?.get(start);
      if (before === undefined) {
        const index: number = found.length;
        found.push({ body, interval: { start, end } });
        if (byEnd === undefined) {
          byEnd = new Map();
          foundByBodyEnd.set(body, byEnd);
        }
        if (!byEnd.has(end)) byEnd.set(end, index);
      } else {
        found[before] =
          { body, interval: { start: found[before]!.interval.start, end } };
        byEnd!.delete(start);
        byEnd!.set(end, before);
      }
    }
  }
  return found;
}

/**
 * A section in one frame may cover both a guided and a free phase. A rigid body needs
 * no mass trajectory while guided. A jointed body keeps one unless a relation pins its root.
 */
function unanchored(
  timed: ITimed,
  bodyHolders: readonly ITimed["holders"][number][],
  interval: IAutoMovieMotionInterval,
  isJointed: boolean,
): readonly IAutoMovieMotionInterval[] {
  const { schedule } = timed;
  const free: IAutoMovieMotionInterval[] = [];
  let from: number = interval.start;
  for (const held of bodyHolders) {
    const { start, end } = schedule.phases[held.phase]!.interval;
    if (end <= interval.start || interval.end <= start) continue;
    if (held.relations.length === 0) continue;
    if (isJointed && !isPinned(timed, held)) continue;
    // The rolling layer turns a rigid root in response to its travel.
    // Only a driven layer or another holder can prescribe that travel.
    if (!isJointed && held.relations.length === 1 &&
      timed.rolling.layers.some(({ body, leads }) => body === held.body &&
        leads.some((lead) => lead.statement === held.relations[0] && lead.turns &&
          !lead.shifts && lead.pivot === null && lead.interval.start <= start && end <= lead.interval.end)))
      continue;
    if (from < start) free.push({ start: from, end: start });
    from = end;
  }
  if (from === interval.start) return [interval];
  if (from < interval.end) free.push({ start: from, end: interval.end });
  return free;
}

/**
 * Whether one relation alone says where the root of a jointed body is, so that no weight moves it.
 *
 * A relation that fixes all six directions of a root-rigid link against a stationary frame pins the
 * root completely. A translational-only hold that leaves turns open still pins the root when it is
 * the body's carrying holder and either explicitly leads the body or rides an articulated link of a
 * fixed body. A stationary support pins it too where only the turn about the line of the weight stays
 * open. A support with another open turn does not, because the weight then moves the centre of mass over
 * the contact, as `leadsOfContacts` writes it. Nor does an unstated contact with another unfixed body.
 *
 * Two relations that say equally much can ask for different places, and then neither counts.
 */
function isPinned(
  { staging }: ITimed,
  { body, holder, relations }: ITimed["holders"][number],
): boolean {
  const carried = holder >= 0 ? holderLink(staging, body, holder) : null;
  const isRigidOnFixed = (
    link: { readonly body: number; readonly link: number },
  ): boolean => {
    if (link.body < 0) return false;
    const { fixed, rig: { links } } = staging.bodies[link.body]!;
    if (!fixed) return false;
    for (let at: number = link.link; at > 0; at = links[at]!.parent)
      if (links[at]!.count > 0) return false;
    return true;
  };
  const isStationary = (index: number): boolean => {
    const link: ReturnType<typeof holderLink> = holderLink(staging, body, index);
    if (link === null) return false;
    return link.body < 0 || isRigidOnFixed(link);
  };
  const isCarriedPin = (index: number): boolean => {
    if (carried === null) return false;
    const link: ReturnType<typeof holderLink> = holderLink(staging, body, index);
    if (link === null || link.body !== carried.body || link.link !== carried.link)
      return false;
    const resolved = staging.statements[index]!;
    const { statement } = resolved;
    if (statement.type === "relation" && (statement.lead === 0 || statement.lead === 1)) {
      const led: readonly number[] = frameBodies(resolved.frames[statement.lead]!);
      if (led.length === 1 && led[0] === body) return true;
    }
    return link.body >= 0 && staging.bodies[link.body]!.fixed && !isRigidOnFixed(link);
  };
  const whole: Int32Array = relations.filter(
    (index: number): boolean =>
      holdsRootWhole(staging, staging.statements[index]!, body) &&
      (isStationary(index) || isCarriedPin(index)),
  );
  if (whole.length > 0) return whole.length === 1;
  const pins: Int32Array = relations.filter(
    (index: number): boolean =>
      holdsPlace(staging, body, index) &&
      (isStationary(index) || isCarriedPin(index)),
  );
  return pins.length === 1 &&
    (isCarriedPin(pins[0]!) || turnsUpright(staging, body, pins[0]!));
}

/**
 * Whether a relation that holds a place against a frame that stands leaves a body no other turn than
 * the one about the line of its weight, about which that weight has no moment.
 */
function turnsUpright(
  staging: ITimed["staging"],
  body: number,
  relation: number,
): boolean {
  const { gravity } = staging.staging;
  const pull: number = AutoMovieGeometryVector3.length(gravity);
  const other: IAutoMovieResolvedFrame | undefined = staging.statements[relation]!.frames
    .slice(0, 2)
    .find((frame) => frame.type === "fixed" && frame.body !== body);
  const stands: IAutoMovieRigidTransform | null = other === undefined
    ? null
    : standingFrame(staging, other);
  if (stands === null || pull === 0) return false;
  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  // While the two other turns are held at 0, both frames share the axis of the third one.
  const free = (["turnX", "turnY", "turnZ"] as const).filter((name) => {
    const turn: (typeof hold)[typeof name] = hold[name];
    return turn !== undefined && (turn.type !== "held" || turn.value !== 0);
  });
  if (free.length !== 1) return false;
  const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    stands.rotation,
    { x: Number(free[0] === "turnX"), y: Number(free[0] === "turnY"), z: Number(free[0] === "turnZ") },
  );
  return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, gravity)) <= LEANING * pull;
}

/** Sine of the angle by which an axis may lean and still count as upright. The weight then has a millionth of its moment about it. */
const LEANING: number = 1e-6;

/**
 * The times in which a thing without joints is led to a contact that states its approach.
 *
 * @param since Second at which an approach sets off that does not state its begin.
 */
function approachesOf(
  timed: ITimed,
  body: number,
  since: number,
  candidates: readonly number[],
): readonly IMovement.ILed[] {
  const { staging, schedule: { seconds } } = timed;
  const result: IMovement.ILed[] = [];
  for (const number of candidates) {
    if (!placesRootAlone(timed, body, number)) continue;
    const { from } = approachOf(staging.statements[number]!)!;
    result.push({
      body,
      interval: {
        start: from === null ? since : seconds[from]!,
        end: statementInterval(staging, seconds, number).start,
      },
    });
  }
  return result;
}

/** What is left of some times without another one. */
function without(
  times: readonly IAutoMovieMotionInterval[],
  { interval }: IMovement.ILed,
): readonly IAutoMovieMotionInterval[] {
  return times.flatMap(({ start, end }) =>
    [
      { start, end: Math.min(end, interval.start) },
      { start: Math.max(start, interval.end), end },
    ].filter((one) => one.start < one.end),
  );
}
