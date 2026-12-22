import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySortedSearchOperations as Sorted,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFootBearing } from "./IFootBearing";
import type { IGaitContact } from "./IGaitContact";
import type { IGaitEvent } from "./IGaitEvent";
import type { IGaitMotion } from "./IGaitMotion";
import type { IGaitStance } from "./IGaitStance";
import type { IStanceFoot } from "./IStanceFoot";
import type { IStancePlan } from "./IStancePlan";
import type { IStanceReference } from "./IStanceReference";
import type { IStanceSole } from "./IStanceSole";
import { LEG_MOTION } from "./LEG_MOTION";
import { TIME_UNIT } from "./TIME_UNIT";
import { pivotSole } from "./pivotSole";
import { placeLevel } from "./placeLevel";
import { prepareFootPath } from "./prepareFootPath";
import { soleHeading } from "./soleHeading";

type Part = IAutoMovieMotionHumanSupport.Part;
type Row = Pick<Reader.IContact, "part" | "kind" | "region">;

const ROWS: Readonly<Record<Exclude<Part, "leftFoot" | "rightFoot">, Row>> = {
  leftHand: { part: "leftHand", kind: "bear", region: "palmLeft" },
  rightHand: { part: "rightHand", kind: "bear", region: "palmRight" },
  leftKnee: { part: "leftLowerLeg", kind: "bear", region: "kneeLeft" },
  rightKnee: { part: "rightLowerLeg", kind: "bear", region: "kneeRight" },
  seat: { part: "seat", kind: "seat" },
  back: { part: "back", kind: "lie" },
  front: { part: "chest", kind: "lie", region: "sternum" },
};

/** One plan's part in the root's path, with what its start misses of the path before it. */
interface IStretch {
  start: number;
  end: number;
  read: (second: number) => IGaitMotion;
}

/** A foot's bearing with the contact it comes from. */
interface IOwnedBearing extends IFootBearing {
  owner: IStancePlan;
  contact: IGaitContact;
}

/**
 * Join the plans of one performer into the reference of its stance and travel.
 *
 * It states where the root and the feet are wanted at every instant and judges
 * no reach, range or balance. Where a plan does not start where the body is, the
 * difference fades until its first foot lands, so the root's path keeps its
 * speed across the plans. Between two plans the root goes on from the speed of
 * the one to that of the other.
 *
 * @param props.entry The root and the soles' frames where the first plan starts.
 * @param props.plans At least one, ordered by their start.
 */
export function prepareStanceReference(props: {
  performer: string;
  entry: IGaitStance;
  feet: Readonly<Record<AutoMovieHumanSide, IStanceFoot>>;
  plans: readonly IStancePlan[];
}): IStanceReference {
  const { performer, entry, feet, plans } = props;
  const start: number = plans[0]!.start;
  /** A plan ends exactly where the next one starts, though their sums may round apart. */
  function closing(k: number): number {
    const { start: from, plan, film: exact } = plans[k]!;
    const next: number | undefined = plans[k + 1]?.start;
    const until: number = exact?.(plan.seconds) ?? from + plan.seconds;
    return next === undefined ? until : Math.min(next, until);
  }
  function film(k: number, second: number): number {
    const { start: from, plan, film: exact } = plans[k]!;
    return second >= plan.seconds ? closing(k) : exact?.(second) ?? from + second;
  }

  const end: number = closing(plans.length - 1);
  const stretches: IStretch[] = [];
  let arrived: IGaitMotion = { ...entry.root, velocity: { x: 0, y: 0, z: 0 }, turning: 0 };
  for (const [k, { start: from, plan, guide, frame }] of plans.entries()) {
    const turned: number = frame ? soleHeading(frame) : 0;
    function own(second: number): IGaitMotion {
      const { position, heading, velocity, turning }: IGaitMotion = guide(second - from);
      return frame ? { position: Rigid.preparePoint(frame)(position), heading: heading + turned,
        velocity: placeLevel({ x: 0, y: 0, z: 0 }, turned, velocity).position, turning } : { position, heading, velocity, turning };
    }
    const first: IGaitMotion = own(from);
    const before: IStretch | undefined = stretches.at(-1);
    if (before && before.end < from) {
      stretches.push(bridge(before.end, from, arrived, first));
      arrived = first;
    }
    const lead: IGaitMotion = k === 0 ? { ...arrived, velocity: first.velocity, turning: first.turning } : arrived;
    const landing: number = plan.contacts.reduce((least: number, contact: IGaitContact): number =>
      contact.start > 0 ? Math.min(least, contact.start) : least, plan.seconds);
    const until: number = closing(k);
    const stretch: IStretch = { start: from, end: until, read: join(own, lead, first, from, film(k, landing)) };
    stretches.push(stretch);
    arrived = stretch.read(until);
  }
  const starts: Float64Array = Float64Array.from(stretches, (stretch: IStretch): number => stretch.start);
  function root(second: number, side?: "left" | "right"): IGaitMotion {
    const time: number = Math3.clamp(second, start, end);
    const k: number = Math.max(0, Sorted.searchSorted(starts, time, side === "left" ? "left" : "right") - 1);
    const motion: IGaitMotion = stretches[k]!.read(time);
    return second < start || second > end ? { ...motion, velocity: { x: 0, y: 0, z: 0 }, turning: 0 } : motion;
  }

  function place(owner: IStancePlan, frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return owner.frame ? Rigid.prepareCompose(owner.frame)(frame) : frame;
  }
  function bear(side: AutoMovieHumanSide): IOwnedBearing[] {
    const own: IOwnedBearing[] = [];
    let rest: IAutoMovieRigidTransform = entry.feet[side];
    for (const [k, owner] of plans.entries()) for (const contact of owner.plan.contacts) {
      if (contact.effector !== `${side}Foot`) continue;
      const from: number = film(k, contact.start), to: number = film(k, contact.end);
      const at: IGaitMotion = root(from);
      // A foot that the pose places keeps its place beside the root, as deep as it stood.
      const beside: IAutoMovieRigidTransform = Rigid.prepareCompose(placeLevel(at.position, at.heading, { x: 0, y: 0, z: 0 }))(
        Rigid.prepareRelative(placeLevel(entry.root.position, entry.root.heading, { x: 0, y: 0, z: 0 }))(entry.feet[side]));
      const previous: IOwnedBearing | undefined = own.at(-1);
      const stays: boolean = previous?.end === from;
      // A foot that has turned with the body stays as it turned.
      if (stays && previous!.free) rest = pivotSole(feet[side], previous!, root, from);
      const sole: IAutoMovieRigidTransform = contact.place ? place(owner, contact.place) : stays ? rest : beside;
      const moved: boolean = stays && !sameFrame(rest, sole);
      if (stays && !moved && !previous!.free && contact.turn === "held" && previous!.owner === owner) {
        previous!.end = to;
        continue;
      }
      own.push({ start: from, end: to, place: sole, free: contact.turn === "free",
        slide: stays ? Math.min(contact.slide ?? (moved ? LEG_MOTION * TIME_UNIT : 0), to - from) : 0,
        opened: owner.start, lift: contact.lift ?? owner.lift, owner, contact,
        ...(contact.about && { about: contact.about }), ...(contact.flat && { flat: contact.flat }),
        ...(contact.pitch !== undefined && { pitch: contact.pitch }),
        ...(contact.apex !== undefined && { apex: film(k, contact.apex) }),
        ...(contact.over && { over: owner.frame ? contact.over.map(Rigid.preparePoint(owner.frame)) : contact.over }) });
      rest = sole;
    }
    return own.sort((a: IOwnedBearing, b: IOwnedBearing): number => a.start - b.start);
  }
  const bearings: Readonly<Record<AutoMovieHumanSide, readonly IOwnedBearing[]>> = { left: bear("left"), right: bear("right") };
  function path(side: AutoMovieHumanSide): ReturnType<typeof prepareFootPath> {
    const beyond: AutoMovieHumanSide = side === "left" ? "right" : "left";
    return prepareFootPath({ foot: feet[side], bearings: bearings[side], other: bearings[beyond], beyond: feet[beyond],
      entry: entry.feet[side], root, start, end });
  }
  const paths: Readonly<Record<AutoMovieHumanSide, ReturnType<typeof prepareFootPath>>> = { left: path("left"), right: path("right") };

  const contacts: Reader.IContact[] = [];
  function publish(row: Row, owner: IStancePlan, contact: IGaitContact, from: number, to: number, point?: IAutoMovieVector3): void {
    contacts.push({ ...row, performer, action: owner.action, start: from, end: to, counterpart: null,
      support: owner.support?.(contact) ?? (contact.place
        ? { kind: "ground", frame: place(owner, contact.place) } : { kind: "ground" }),
      ...(point && { socket: { type: "point", point } }) });
  }
  for (const side of ["left", "right"] as const) for (const phase of paths[side].phases) {
    const { owner, contact }: IOwnedBearing = bearings[side][phase.bearing]!;
    publish({ part: `${side}Foot`, kind: phase.kind }, owner, contact, phase.start, phase.end, phase.point);
  }
  for (const [k, owner] of plans.entries()) for (const contact of owner.plan.contacts) {
    const { effector } = contact;
    if (effector !== "leftFoot" && effector !== "rightFoot")
      publish(ROWS[effector], owner, contact, film(k, contact.start), film(k, contact.end));
  }
  contacts.sort((a: Reader.IContact, b: Reader.IContact): number => a.start - b.start || a.end - b.end);

  const events: IGaitEvent[] = plans.flatMap(({ plan }: IStancePlan, k: number): IGaitEvent[] =>
    plan.events.map(({ name, second }: IGaitEvent): IGaitEvent => ({ name, second: film(k, second) })));
  events.sort((a: IGaitEvent, b: IGaitEvent): number => a.second - b.second);
  const keys: number[] = [...new Set([
    ...stretches.flatMap((stretch: IStretch): number[] => [stretch.start, stretch.end]),
    ...contacts.flatMap((contact: Reader.IContact): number[] => [contact.start, contact.end]),
    ...paths.left.keys, ...paths.right.keys,
  ])].sort((a: number, b: number): number => a - b);
  return {
    contacts, root, events, keys,
    foot: (side: AutoMovieHumanSide, second: number, limit?: "left" | "right"): IStanceSole => paths[side].read(second, limit === "left"),
  };
}

/** Go on from one motion to another over an interval that no plan covers. */
function bridge(start: number, end: number, from: IGaitMotion, to: IGaitMotion): IStretch {
  const span: number = end - start;
  function read(second: number): IGaitMotion {
    const u: number = (second - start) / span;
    const [a, da, b, db]: readonly number[] = [(1 + 2 * u) * (1 - u) ** 2, u * (1 - u) ** 2 * span, u ** 2 * (3 - 2 * u), u ** 2 * (u - 1) * span];
    const [ra, rda, rdb]: readonly number[] = [6 * u * (u - 1) / span, (1 - u) * (1 - 3 * u), u * (3 * u - 2)];
    function mix(p: number, dp: number, q: number, dq: number): readonly [value: number, rate: number] {
      return [a! * p + da! * dp + b! * q + db! * dq, ra! * (p - q) + rda! * dp + rdb! * dq];
    }
    const position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 }, velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const axis of ["x", "y", "z"] as const)
      [position[axis], velocity[axis]] = mix(from.position[axis], from.velocity[axis], to.position[axis], to.velocity[axis]);
    const faced: number = from.heading + Math3.shortestDegrees(to.heading - from.heading);
    const [heading, turning]: readonly [number, number] = mix(from.heading, from.turning, faced, to.turning);
    return { position, velocity, heading, turning };
  }
  return { start, end, read };
}

/** Carry what a plan's start misses of the arrived motion, and fade it out until a second. */
function join(
  own: (second: number) => IGaitMotion, arrived: IGaitMotion, first: IGaitMotion, start: number, until: number,
): (second: number) => IGaitMotion {
  const rest: IGaitMotion = { position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 }, heading: 0, turning: 0 };
  const missed: IGaitMotion = {
    position: V.subtract(arrived.position, first.position), velocity: V.subtract(arrived.velocity, first.velocity),
    heading: Math3.shortestDegrees(arrived.heading - first.heading), turning: arrived.turning - first.turning,
  };
  if (V.length(missed.position) === 0 && V.length(missed.velocity) === 0 && missed.heading === 0 && missed.turning === 0) return own;
  const fade: IStretch = bridge(start, until, missed, rest);
  return (second: number): IGaitMotion => {
    const motion: IGaitMotion = own(second);
    if (second >= until) return motion;
    const more: IGaitMotion = fade.read(second);
    return { position: V.add(motion.position, more.position), velocity: V.add(motion.velocity, more.velocity),
      heading: motion.heading + more.heading, turning: motion.turning + more.turning };
  };
}

function sameFrame(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return V.equals(a.position, b.position) && V.equals(a.rotation, b.rotation) && a.rotation.w === b.rotation.w;
}
