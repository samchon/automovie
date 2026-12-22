import {
  type AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IWearTie } from "../human-dressing/IWearTie";
import { askBody } from "./askBody";
import type { BodyChoices } from "./BodyChoices";
import { easeBodyFreedoms } from "./easeBodyFreedoms";
import { easedAttitude } from "./easedAttitude";
import { findReferenceBreaks } from "./findReferenceBreaks";
import { FRAMES } from "./FRAMES";
import type { IBodyActor } from "./IBodyActor";
import type { IBodyClearance } from "./IBodyClearance";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyDrift } from "./IBodyDrift";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyMoment } from "./IBodyMoment";
import type { IBodySolution } from "./IBodySolution";
import type { IBodyTether } from "./IBodyTether";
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
 * Search the change that keeps every limit of some bodies.
 *
 * Everything that the search reads stays in here. What it returns names the
 * bodies, their laws and the solution alone.
 *
 * @returns Null without a measured body.
 */
export function searchBodies(props: {
  readonly members: readonly IBodyMember[];
  readonly interval: IAutoMovieMotionInterval;
  readonly events: readonly number[];
  readonly ties?: readonly IWearTie[];
}): {
  readonly actors: readonly IBodyActor[];
  readonly ties: readonly IBodyTether[];
  readonly carriers: ReturnType<typeof prepareBodyCarriers>;
  readonly choices: BodyChoices;
  readonly solution: IBodySolution | null;
} | null {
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

  const actors: readonly IBodyActor[] = members.flatMap((member, m) => {
    const material = states.some(({ subjects }) => subjects[m]) ? member.material() : null;
    if (!material) return [];
    const { rig, contacts, supports, added } = member;
    const tools = prepareBody(rig.skeleton!, material.segments);
    return [{ member, m, tools, move: prepareBodyMove(rig, tools),
      demand: prepareBodyDemand({ rig, body: tools, contacts, soles: material.soles, terminal: end, supports, added }) }];
  });
  if (!actors.length) return null;
  const jumped = actors.map(({ tools }) => prepareBodyJump(tools.body));

  const order: ReadonlyMap<string, number> = new Map(actors.map(({ member: { id } }, a) => [id, a]));
  const ties: readonly IBodyTether[] = (props.ties ?? []).flatMap((tie) => {
    const a = order.get(tie.from.performer), b = order.get(tie.to.performer);
    return a === undefined || b === undefined ? [] : [{ ...tie, ends: [a, b] as const }];
  });
  // Flesh gives way by what film shows, as within one body.
  const pairs = actors.flatMap((first, a) => actors.slice(a + 1).map((second, k) => ({ a, b: a + 1 + k,
    set: Separation.prepareSeparationSet({ bodies: [first.tools.clearance.shape, second.tools.clearance.shape],
      gap: (one, two) => one.body === two.body ? null : Film.FILM_REFINEMENT - Film.FILM_SELF }) })));
  const carriers = prepareBodyCarriers(actors.map(({ member: { id }, tools: { body: { count } } }) => ({ id, count })));
  const pieces: readonly number[] = [...events, ...cuts.keys()];
  const asked = states.map(({ instant, subjects }) => actors.map((actor) => askBody(actor, subjects[actor.m]!, instant)));
  const flat = asked.flatMap((demands, i) => demands.flatMap((demand, a) => demand ? [{ i, a, demand }] : []));
  const freedoms = prepareBodyFreedoms(flat.map(({ demand }) => demand));
  const moments: IBodyMoment[] = states.flatMap(({ time, event, left }, i) => {
    const demands = asked[i]!;
    const before = !left && states[i - 1]?.time === time ? asked[i - 1]! : null;
    return demands.some((demand) => demand) ? [open(time, event, left, demands, before)] : [];
  });
  const solution: IBodySolution | null = prepareBodyChange({
    actors: actors.map(({ tools: { body, stride } }) => ({ body, stride })), freedoms, moments, broken: [...broken],
    ease: () => easeBodyFreedoms(freedoms.choices, freedoms.motions, flat.map(({ demand }) => demand), (k, limb) => {
      const { i, a } = flat[k]!;
      const { member, m } = actors[a]!;
      return easedAttitude(member.rig, states[i]!.subjects[m]!, limb);
    }),
    between(time) {
      const instant: Reader.IInstant = { filmSecond: time };
      const demands = actors.map((actor) => askBody(actor, actor.member.read(instant), instant));
      return demands.some((demand) => demand) ? open(time, false, false, demands, null) : null;
    },
  });
  return { actors, ties, carriers, choices: freedoms.choices, solution };

  /** The reference beside an instant, on the side where nothing begins or ends in between. */
  function drift(a: number, time: number, left: boolean): IBodyDrift | null {
    const seconds: number = left || pieces.some((event) => time < event && event <= time + BESIDE) ? -BESIDE : BESIDE;
    const instant: Reader.IInstant = { filmSecond: time + seconds };
    const demand: IBodyDemand | null = askBody(actors[a]!, actors[a]!.member.read(instant), instant);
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
      actor, tools: actors[actor]!.tools, pose: shown[actor]!, demand, carriers: carried[actor]!, choices: freedoms.choices,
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
      jumps: demands.map((demand, a) => demand && before?.[a] ? jumped[a]!(before[a], demand) : null),
      sources: [...present.flatMap(({ sources }) => sources), ...between.map(({ source }) => source), ...taut ? [taut.source] : []],
      free: [...new Set(present.flatMap(({ free }) => free))],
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
