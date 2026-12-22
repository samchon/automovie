import {
  type AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometrySeparationOperations as Separation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IWearTie } from "../human-dressing/IWearTie";
import { easedAttitude } from "./easedAttitude";
import { findReferenceBreaks } from "./findReferenceBreaks";
import { FRAMES } from "./FRAMES";
import type { IBodyClearance } from "./IBodyClearance";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";
import type { IBodyFreedom } from "./IBodyFreedom";
import type { IBodyHold } from "./IBodyHold";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyMoment } from "./IBodyMoment";
import type { IBodyMover } from "./IBodyMover";
import { placeBodyHold } from "./placeBodyHold";
import { prepareBody } from "./prepareBody";
import { prepareBodyCarriers } from "./prepareBodyCarriers";
import { prepareBodyChange } from "./prepareBodyChange";
import { prepareBodyDemand } from "./prepareBodyDemand";
import { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { prepareBodyJump } from "./prepareBodyJump";
import { prepareBodyMove } from "./prepareBodyMove";
import { prepareBodyRows } from "./prepareBodyRows";
import { prepareBodyTies } from "./prepareBodyTies";
import { prepareSeparationRows } from "./prepareSeparationRows";

/** Seconds between two readings of the reference that give its rate. */
const BESIDE: number = 0.001;

/** One instant at which the reference of every member is read. */
interface IState {
  readonly time: number;
  /** Whether something begins, ends or jumps here. */
  readonly event: boolean;
  /** Whether this is the left limit of its time. */
  readonly left: boolean;
  readonly instant: Reader.IInstant;
  readonly subjects: readonly (Reader.ISubject | null)[];
}

/**
 * Prepare whole bodies to answer for what their limbs alone cannot, and for what
 * the layers add to them. Bodies that carry each other's holds change together.
 *
 * @param props.members Those that change together.
 * @param props.events The seconds at which something begins or ends for one of them.
 * @param props.ties What ties two of their parts together, or two parts of one.
 * @returns For each member the pose that keeps every limit at an instant, or null
 *   when its reference keeps them all without a layer or its body has no measure.
 *   `turned` tells how a hold that may give was turned from its own frame.
 */
export function prepareBodyFit(props: {
  readonly members: readonly IBodyMember[];
  readonly interval: IAutoMovieMotionInterval;
  readonly events: readonly number[];
  readonly ties?: readonly IWearTie[];
}): { readonly movers: readonly (IBodyMover | null)[]; turned(freedom: IBodyFreedom): Frame | null } {
  const { members, interval: { start, end } } = props;
  const events = new Set([start, end, ...props.events.filter((time) => start < time && time < end)]);
  const times = new Set(events);
  for (let frame: number = Math.ceil(start * FRAMES); frame / FRAMES < end; ++frame) times.add(frame / FRAMES);
  const read = (time: number, event: boolean, left: boolean, instant: Reader.IInstant): IState =>
    ({ time, event, left, instant, subjects: members.map((member) => posed(member.read(instant))) });
  const seen: IState[] = [...times].sort((a, b) => a - b).flatMap((time) => {
    if (!events.has(time)) return [read(time, false, false, { filmSecond: time })];
    return [...time === start ? [] : [read(time, true, true, { filmSecond: time, side: "left" })],
      ...time === end ? [] : [read(time, true, false, { filmSecond: time, side: "right" })]];
  });

  // Where a reference jumps, everyone is read on both sides of the jump.
  const broken = new Set<number>();
  const cuts = new Map<number, number>();
  for (const [m, member] of members.entries()) {
    const { breaks, parted } = findReferenceBreaks(seen.flatMap(({ time, subjects }) =>
      subjects[m] ? [{ time, subject: subjects[m] }] : []), (instant) => posed(member.read(instant)));
    for (const time of parted) broken.add(time);
    for (const { time, before } of breaks) if (time < end) {
      broken.add(time);
      cuts.set(time, Math.min(before, cuts.get(time) ?? before));
    }
  }
  const states: readonly IState[] = [...seen.filter(({ time }) => !cuts.has(time)),
    ...[...cuts].flatMap(([time, before]) => [read(time, true, true, { filmSecond: before }),
      read(time, true, false, { filmSecond: time, side: "right" })])]
    .sort((a, b) => a.time - b.time || Number(b.left) - Number(a.left));

  const actors = members.flatMap((member, m) => {
    const material = states.some(({ subjects }) => subjects[m]) ? member.material() : null;
    if (!material) return [];
    const { rig, contacts, supports, added } = member;
    const tools = prepareBody(rig.skeleton!, material.segments);
    return [{ member, m, tools, move: prepareBodyMove(rig, tools), jumped: prepareBodyJump(tools.body),
      demand: prepareBodyDemand({ rig, body: tools, contacts, soles: material.soles, terminal: end, supports, added }) }];
  });
  if (!actors.length) return { movers: members.map(() => null), turned: () => null };

  const order: ReadonlyMap<string, number> = new Map(actors.map(({ member: { id } }, a) => [id, a]));
  const ties = (props.ties ?? []).flatMap((tie) => {
    const a = order.get(tie.from.performer), b = order.get(tie.to.performer);
    return a === undefined || b === undefined ? [] : [{ ...tie, ends: [a, b] as const }];
  });
  // Flesh gives way by what film shows, as within one body.
  const pairs = actors.flatMap((first, a) => actors.slice(a + 1).map((second, k) => ({ a, b: a + 1 + k,
    set: Separation.prepareSeparationSet({ bodies: [first.tools.clearance.shape, second.tools.clearance.shape],
      gap: (one, two) => one.body === two.body ? null : Film.FILM_REFINEMENT - Film.FILM_SELF }) })));
  const carriers = prepareBodyCarriers(actors.map(({ member: { id }, tools: { body: { count } } }) => ({ id, count })));
  const pieces: readonly number[] = [...events, ...cuts.keys()];
  const asked = states.map(({ instant, subjects }) => actors.map(({ m }, a) => ask(a, subjects[m]!, instant)));
  const flat = asked.flatMap((demands, i) => demands.flatMap((demand, a) => demand ? [{ i, a, demand }] : []));
  const freedoms = prepareBodyFreedoms(flat.map(({ demand }) => demand), (k, limb) => {
    const { i, a } = flat[k]!;
    const { member, m } = actors[a]!;
    return easedAttitude(member.rig, states[i]!.subjects[m]!, limb);
  });
  const moments: IBodyMoment[] = states.flatMap(({ time, event, left }, i) => {
    const demands = asked[i]!;
    const before = !left && states[i - 1]?.time === time ? asked[i - 1]! : null;
    return demands.some((demand) => demand) ? [open(time, event, left, demands, before)] : [];
  });
  const found = prepareBodyChange({
    actors: actors.map(({ tools: { body, stride } }) => ({ body, stride })), freedoms, moments, broken: [...broken],
    between(time) {
      const instant: Reader.IInstant = { filmSecond: time };
      const demands = actors.map(({ member }, a) => ask(a, posed(member.read(instant)), instant));
      return demands.some((demand) => demand) ? open(time, false, false, demands, null) : null;
    },
  });

  // What a read shows. Nothing is searched for here.
  const poses: readonly Solve.IArticulatedPose[] = actors.map(({ tools }) => tools.body.open());
  const changes: readonly Float64Array[] = actors.map(({ tools }) => new Float64Array(tools.body.count));
  const rates: readonly Float64Array[] = actors.map(({ tools }) => new Float64Array(tools.body.count));
  return { turned: freedoms.turned, movers: members.map((member) => {
    const a: number = actors.findIndex((actor) => actor.member === member);
    if (a < 0 || (!found && !member.added)) return null;
    const { move } = actors[a]!;
    return Object.assign((subject: Reader.ISubject, instant: Reader.IInstant): IBodyMover.IShown => {
      const demand: IBodyDemand | null = ask(a, posed(subject), instant);
      if (!demand) return { subject, missed: [] };
      const { filmSecond, side } = instant;
      found?.curve(filmSecond, side === "left" || (side === undefined && filmSecond === end), changes, rates);
      const { subject: shown, missed } = move(subject, demand, taken(a, demand, instant), changes[a]!, rates[a]!);
      return { subject: shown, missed: [...missed, ...stretched(a, demand, instant)] };
    },{ refusal: found?.refusal ?? null });
  }) };

  function ask(a: number, subject: Reader.ISubject | null, instant: Reader.IInstant): IBodyDemand | null {
    const { member: { loose, terms }, demand } = actors[a]!;
    return subject && demand(subject, instant, (limb) => loose(limb, instant), (limb) => terms(limb, instant));
  }
  /** The frames to which the solve took the holds that give or that a body carries. */
  function taken(a: number, demand: IBodyDemand, instant: Reader.IInstant): ReadonlyMap<IBodyHold, Frame> {
    const frames = new Map<IBodyHold, Frame>();
    if (!demand.holds.some(({ attitude, terms: { free, on } }) => (attitude && free.length) || on)) return frames;
    const names: ReadonlySet<string | undefined> = new Set(demand.holds.map(({ terms }) => terms.on?.performer));
    const demands = actors.map(({ member }, b) => b === a ? demand
      : names.has(member.id) ? ask(b, posed(member.read(instant)), instant) : null);
    for (const [b, item] of demands.entries()) if (item) poses[b]!.refer(item.stated.root, item.stated.joints);
    const carried = carriers(demands, poses)[a]!;
    for (const [b, item] of demands.entries()) if (item) {
      poses[b]!.refer(item.root, item.joints);
      poses[b]!.move(changes[b]!, 0);
    }
    for (const [i, hold] of demand.holds.entries())
      if ((hold.attitude && hold.terms.free.length) || carried[i])
        frames.set(hold, placeBodyHold(hold, carried[i]!, freedoms).frame);
    return frames;
  }
  /** The ties from an actor that the poses shown stretch beyond their length. */
  function stretched(a: number, demand: IBodyDemand, instant: Reader.IInstant): IBodyMover.IMiss[] {
    const { filmSecond: time, side } = instant;
    const left: boolean = side === "left" || (side === undefined && time === end);
    return ties.flatMap(({ from, to, length, start: since, end: until, ends: [own, b] }) => {
      if (own !== a || !(left ? since < time && time <= until : since <= time && time < until)) return [];
      const other: IBodyDemand | null = b === a ? demand : ask(b, posed(actors[b]!.member.read(instant)), instant);
      if (!other) return [];
      for (const [actor, { root, joints }] of [[a, demand], [b, other]] as const) {
        poses[actor]!.refer(root, joints);
        poses[actor]!.move(changes[actor]!, 0);
      }
      const metres: number = V.distance(poses[a]!.point(from.bone, from.local), poses[b]!.point(to.bone, to.local)) - length;
      return metres > Film.FILM_REFINEMENT ? [{ bone: from.bone, metres, degrees: 0 }] : [];
    });
  }
  /** The reference beside an instant, on the side where nothing begins or ends in between. */
  function drift(a: number, time: number, left: boolean): IBodyDrift | null {
    const seconds: number = left || pieces.some((event) => time < event && event <= time + BESIDE) ? -BESIDE : BESIDE;
    const instant: Reader.IInstant = { filmSecond: time + seconds };
    const demand: IBodyDemand | null = ask(a, posed(actors[a]!.member.read(instant)), instant);
    return demand && { root: demand.root, joints: demand.joints, seconds };
  }
  /** Read the limits of every actor at one instant. */
  function open(time: number, event: boolean, left: boolean, demands: readonly (IBodyDemand | null)[],
    before: readonly (IBodyDemand | null)[] | null): IBodyMoment {
    const shown: readonly Solve.IArticulatedPose[] = actors.map(({ tools }) => tools.body.open());
    for (const [a, demand] of demands.entries()) if (demand) shown[a]!.refer(demand.stated.root, demand.stated.joints);
    const carried = carriers(demands, shown);
    const centres = shown.map((pose, a) => demands[a] && pose.centre());
    const rows = demands.map((demand, actor) => demand && prepareBodyRows({
      actor, tools: actors[actor]!.tools, pose: shown[actor]!, demand, carriers: carried[actor]!, freedoms,
      drift: demand.support?.standing ? drift(actor, time, left) : null, first: time === start,
      loads: demand.loads.flatMap(({ performer, mass }) => {
        const b: number = order.get(performer) ?? -1;
        return centres[b] ? [{ ...actorAt(b, shown), mass, centre: centres[b] }] : [];
      }),
    }));
    const present = rows.flatMap((item) => item ? [item] : []);
    const between = pairs.flatMap(({ a, b, set }) => {
      const first: IBodyDemand | null = demands[a]!, second: IBodyDemand | null = demands[b]!;
      if (!first || !second) return [];
      // Two parts that are held firmly to each other are apart by what the hold says.
      const firm: ReadonlySet<string> = new Set([
        ...firmly(first, actors[b]!.member.id).map(([own, other]) => `${own}/${other}`),
        ...firmly(second, actors[a]!.member.id).map(([own, other]) => `${other}/${own}`)]);
      return [prepareSeparationRows({ set, bodies: [actorAt(a, shown), actorAt(b, shown)], limit: Film.FILM_SELF,
        placements: [shown[a]!.world, shown[b]!.world],
        excludes: ({ first: { bone: own }, second: { bone: other } }) => firm.has(`${own}/${other}`) })];
    });
    const tied = ties.filter(({ start: from, end: to, ends: [a, b] }) =>
      (left ? from < time && time <= to : from <= time && time < to) && demands[a] && demands[b]);
    const taut = tied.length ? prepareBodyTies(tied.map(({ from, to, length, ends: [a, b] }) =>
      ({ from, to, length, actors: [actorAt(a, shown), actorAt(b, shown)] }))) : null;
    const apart: readonly IBodyClearance[] = [...present.flatMap((item) => item.apart), ...between];
    return {
      time, event, left,
      jumps: demands.map((demand, a) => demand && before?.[a] ? actors[a]!.jumped(before[a], demand) : null),
      sources: [...present.flatMap(({ sources }) => sources), ...between.map(({ source }) => source), ...taut ? [taut.source] : []],
      move(moved, moving): void {
        // A hold reads its carrier, so every body moves before a row is read.
        for (const [a, item] of rows.entries()) item?.move(moved[a]!, moving[a]!);
      },
      shares: () => Float64Array.from([...present.flatMap((item) => item.shares()),
        ...between.map((item) => item.share()), ...taut?.shares() ?? []]),
      approach(): void {
        for (const item of apart) item.approach();
      },
      touch(): boolean {
        let touched: boolean = false;
        for (const item of apart) if (item.touch()) touched = true;
        return touched;
      },
    };
  }
  function actorAt(actor: number, shown: readonly Solve.IArticulatedPose[]): IBodyClearance.IActor {
    return { actor, count: actors[actor]!.tools.body.count, pose: shown[actor]! };
  }
}

/** The parts of a body that are fixed to a part of another one in place and turn. */
function firmly({ holds }: IBodyDemand, other: string): (readonly [own: Bone, other: Bone])[] {
  return holds.flatMap(({ bone, exact, target, attitude, terms: { free, on } }) =>
    exact && target && attitude && !free.length && on?.performer === other && !on.grip?.length ? [[bone, on.bone] as const] : []);
}

/** A subject with a pose to change, else null. */
function posed(subject: Reader.ISubject | null): Reader.ISubject | null {
  return subject?.bones && subject.motion ? subject : null;
}
