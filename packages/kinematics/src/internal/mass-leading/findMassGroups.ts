import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { followedBody } from "../contact-resting/followedBody";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { tellAt } from "../finding-placing/tellAt";
import { prepareActivity } from "../frame-moving/prepareActivity";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { simulatedIn } from "../loose-running/simulatedIn";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import type { IOutside } from "../outside-influence/IOutside";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IMassAsked } from "./IMassAsked";
import type { IMassGroup } from "./IMassGroup";
import { assumedMasses } from "./assumedMasses";
import { canBear } from "./canBear";
import { findLed } from "./findLed";
import { isWeighed } from "./isWeighed";

/**
 * Tell whose common mass one step moves, what bears each, and which of them hold each other.
 *
 * A body on the other side of a relation counts by what the author states of it. One that is
 * fixed is held from outside, also on a way, and bears like the ground does. One that is moved
 * in the same step shares a force that nobody knows yet. One whose mass an earlier step has
 * moved bears too, and that step has counted this one as described next.
 *
 * Any other one has weight on a way that is given, its own or the one that it has before a
 * later step moves it. So has all that lies on it in turn. When it hangs on one group alone it
 * is a force on that group. Otherwise it becomes a group whose way is given, so that all share
 * its weight.
 *
 * One that weighs nothing bears like the ground does, and one that no contact can push up counts as
 * borne. Both are told, and so is each mass that nobody states and that is assumed, and what is
 * wrong with a contact. Behind the last second that is finished now nothing is told, because the step
 * that finishes it looks at it again.
 *
 * @param outside What pushes the bodies. A phase is divided where one of them gets a push.
 * @param asked The bodies whose mass is moved, or whose balance is asked on a known way.
 * @param pieces The movement with the first ways of this step. Contacts are read from it.
 * @param all The intervals led by mass in this plan, in time order for each body.
 */
export function findMassGroups(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  step: number,
  asked: readonly IMassAsked[],
  { influences }: IOutside = EMPTY_OUTSIDE,
  all: readonly IMovement.ILed[] = findLed(timed),
): IAutoMovieStagingResult<{ readonly groups: readonly IMassGroup[]; readonly holds: readonly IMassGroup.IHold[] }> {
  const { passes, staging, reads, schedule, steps } = timed;
  const activity = prepareActivity(staging, schedule.seconds);
  const weighed: Set<number> = new Set();
  // The phase cuts advance in time. Each lead can expire only once.
  const leaders = new Map<number, { times: IAutoMovieMotionInterval[]; cursor: number }>();
  for (const { body, interval } of all) {
    const own = leaders.get(body);
    if (own) own.times.push(interval);
    else leaders.set(body, { times: [interval], cursor: 0 });
  }
  const stretchesByBody = new Map<number, { step: number; from: number; to: number }[]>();
  let indexedSteps = false;
  const simulated = new Map<number, { bodies: ReadonlySet<number>; relations: ReadonlySet<number> }>();
  for (const one of simulatedIn(timed))
    if (!simulated.has(one.phase))
      simulated.set(one.phase, { bodies: new Set(one.bodies), relations: new Set(one.relations) });
  const until: number = Math.max(...asked.map(untilOf));
  const groups: IOpenGroup[] = asked.map((one) => ({
    body: one.body,
    isLed: one.isLed,
    isAhead: false,
    until: untilOf(one),
    phases: [],
  }));
  const holds: IMassGroup.IHold[] = [];
  const lastGroup: Map<string, number> = new Map();
  const lastHold: Map<string, number> = new Map();
  const holdersByPhase: Map<number, ITimed["holders"][number][]> = new Map();
  for (const holder of timed.holders) {
    let list = holdersByPhase.get(holder.phase);
    if (list === undefined) {
      list = [];
      holdersByPhase.set(holder.phase, list);
    }
    list.push(holder);
  }

  for (
    const { phase, relations, interval } of
    cutPhases(schedule, asked, influences.pushes)
  ) {
    const loose = simulated.get(phase);
    const isLoose = (relation: number): boolean => loose?.relations.has(relation) ?? false;
    const middle = interval.start + (interval.end - interval.start) / 2;
    const overlaps = ({ start, end }: IAutoMovieMotionInterval): boolean =>
      start < interval.end && interval.start < end;
    const now: readonly number[] = [...asked.keys()].filter((index) =>
      overlaps(asked[index]!.interval),
    );
    if (now.length === 0) continue;
    const tell: IPasses["tell"] = now.some(
      (index) => interval.start < untilOf(asked[index]!),
    )
      ? passes.tell
      : () => undefined;
    const active = activity.at(middle);
    const order: IAutoMovieStagingResult<IAutoMovieResolvedOrder> = passes.orderSolve(
      {
        staging,
        reads,
        active: middle > interval.start && middle < interval.end ? active : active.filter((
          index,
        ) =>
          staging.statements[index]!.statement.type !== "keys" &&
          overlaps(statementInterval(staging, schedule.seconds, index))),
        open: null,
        rows: new Int32Array(0),
        demand: timed.demand,
      },
    );
    if (!order.success) return order;
    const isApart = (body: number): boolean => loose?.bodies.has(body) ??
      false;
    const masses = new Map<number, (typeof order.value.masses)[number]>();
    for (const group of order.value.masses)
      for (const body of group) if (!masses.has(body)) masses.set(body, group);
    const bodiesOf = (body: number): readonly number[] =>
      Array.from(masses.get(body) ?? [body]).filter((one) => one === body || !isApart(one));
    const isLed = (body: number): boolean => {
      const own = leaders.get(body);
      if (!own) return false;
      while (own.cursor < own.times.length && own.times[own.cursor]!.end <= interval.start) ++own.cursor;
      return own.cursor < own.times.length && overlaps(own.times[own.cursor]!);
    };
    // Index occurrences, not statement numbers. A multi-body frame can reach
    // the same bond along several paths and must contribute only once.
    const bonds: { relation: number; sides: readonly (readonly number[])[] }[] = [];
    const byBody = new Map<number, number[]>();
    for (const relation of relations) {
      if (isLoose(relation)) continue;
      const follow = followedBody(timed, relation);
      if (follow !== null && isLed(follow.leader)) continue;
      const sides = staging.statements[relation]!.frames.slice(0, 2).map(ownersOfFrame);
      const index = bonds.length;
      bonds.push({ relation, sides });
      for (const body of new Set(sides.flat())) {
        const list = byBody.get(body);
        if (list) list.push(index);
        else byBody.set(body, [index]);
      }
    }
    const bondsOf = (bodies: readonly number[]): readonly IBond[] => {
      const group = new Set(bodies);
      const indices = incidentBonds(bodies, byBody, 0, bodies.length);
      return indices.flatMap((index): readonly IBond[] => {
        const { relation, sides } = bonds[index]!;
        const own = sides.map((side) => side.some((body) => group.has(body)));
        if (own[0] === own[1]) return [];
        return [{ relation, others: sides[own[0] ? 1 : 0]!.filter((body) => !staging.bodies[body]!.fixed) }];
      });
    };
    const readContacts = (
      bodies: readonly number[],
      bonds: readonly IBond[],
    ): readonly IContact[] => {
      if (bonds.length === 0) return [];
      const original = schedule.phases[phase]!;
      let narrowed: IAutoMovieResolvedSchedule = schedule;
      if (!Object.is(original.interval.start, interval.start) ||
          !Object.is(original.interval.end, interval.end) ||
          original.relations.length !== bonds.length ||
          !bonds.every(({ relation }, i) => relation === original.relations[i])) {
        const phases = schedule.phases.slice();
        phases[phase] = {
          ...original,
          interval,
          relations: Int32Array.from(bonds, ({ relation }) => relation),
        };
        narrowed = { ...schedule, phases };
      }
      const read = passes.readContacts({
        staging,
        schedule: narrowed,
        pieces,
        bodies: Int32Array.from(bodies),
        phase,
      });
      for (const finding of findingsOf(read))
        tell(placeFinding(staging, bonds.find(({ relation }) => relation === finding.value)?.relation ?? bonds[0]!.relation, finding));
      return read.value;
    };

    const phaseHolders: readonly ITimed["holders"][number][] = holdersByPhase.get(phase) ?? [];
    const nodes: INode[] = now.map((index) => {
      const { body, isLed: moves } = asked[index]!;
      return {
        body,
        asked: index,
        isAhead: false,
        bodies: moves
          ? bodiesOf(body)
          : withLoad(timed, [body], phaseHolders).filter((one) => !isApart(one)),
        bearing: [],
        burdens: [],
      };
    });
    const nodeByBody: Map<number, INode> = new Map();
    for (const node of nodes)
      for (const body of node.bodies)
        if (!nodeByBody.has(body)) nodeByBody.set(body, node);
    const links: ILink[] = [];
    const incident = new Map<INode, ILink[]>();
    const join = (link: ILink): void => {
      links.push(link);
      for (const node of [link.a, link.b]) {
        const list = incident.get(node);
        if (list) list.push(link);
        else incident.set(node, [link]);
      }
    };
    const seenLinks: Set<number> = new Set();
    // The list grows by what lies on its members, so each of them is looked at once.
    for (let index: number = 0; index < nodes.length; ++index) {
      const node: INode = nodes[index]!;
      for (const bond of bondsOf(node.bodies)) {
        const other: number | undefined = bond.others[0];
        const beside: INode | undefined = other === undefined
          ? undefined
          : nodeByBody.get(other);
        const ahead = other !== undefined && beside === undefined && isLed(other);
        if (other === undefined || (ahead && stepOf(other, interval) < step))
          node.bearing.push(bond);
        else if (beside === undefined) {
          const { rig } = staging.bodies[other]!;
          if (!isWeighed(rig, rig.mass === null ? passes.weighRig?.(rig).masses : undefined)) {
            tellWeight(other, tell);
            node.bearing.push(bond);
            continue;
          }
          const next: INode = {
            body: other,
            asked: null,
            isAhead: ahead,
            bodies: withLoad(timed, bodiesOf(other), phaseHolders).filter(
              (one) => !isApart(one),
            ),
            bearing: [],
            burdens: [],
          };
          nodes.push(next);
          for (const body of next.bodies)
            if (!nodeByBody.has(body)) nodeByBody.set(body, next);
          seenLinks.add(bond.relation);
          join({ relation: bond.relation, a: node, b: next });
        } else if (!seenLinks.has(bond.relation)) {
          seenLinks.add(bond.relation);
          join({ relation: bond.relation, a: node, b: beside });
        }
      }
    }

    // From the outermost inward, so what lies on a burden is a part of it.
    // A stack carried by later steps need not be flattened and sorted
    // at every level. Gather its members only for support checks and output.
    const carried = new Map<INode, { relation: number; load: INode }[]>();
    const members = (root: INode): readonly number[] => {
      if (!carried.has(root)) return root.bodies;
      const open = [root];
      const result: number[] = [];
      for (const node of open) {
        for (const body of node.bodies) result.push(body);
        for (const { load } of carried.get(node) ?? []) open.push(load);
      }
      return result.sort((a, b) => a - b);
    };
    const removedNodes: Set<INode> = new Set();
    const removedLinks: Set<ILink> = new Set();
    for (let index: number = nodes.length - 1; index >= 0; --index) {
      const node: INode = nodes[index]!;
      if (node.asked !== null || node.bearing.length > 0) continue;
      const own: readonly ILink[] = (incident.get(node) ?? []).filter(
        (link) => !removedLinks.has(link),
      );
      const bearers: readonly INode[] = [
        ...new Set(own.map(({ a, b }) => (a === node ? b : a))),
      ];
      if (!node.isAhead) {
        const known: IContact[] = [];
        for (const { relation, a, b } of own) {
          known.push(
            ...readContacts((a === node ? b : a).bodies, [{ relation, others: [] }]),
          );
        }
        const isBorne: IAutoMovieStagingResult<boolean> =
          known.length < own.length
            ? { success: true, value: true }
            : canBear(
                {
                  ...timed,
                  passes: {
                    ...passes,
                    tell: tellAt({ tell }, ["bodies", node.body]),
                  },
                },
                pieces,
                members(node),
                known,
                interval,
              );
        if (!isBorne.success) return isBorne;
        if (!isBorne.value)
          tellBurden(node.body, bearers.map(({ body }) => body), interval, tell);
      }
      if (bearers.length > 1) continue;
      const bearer = bearers[0]!;
      const burden = { relation: own[0]!.relation, load: node };
      const list = carried.get(bearer);
      if (list) list.push(burden);
      else carried.set(bearer, [burden]);
      removedNodes.add(node);
      for (const link of own) removedLinks.add(link);
    }
    const keptNodes: readonly INode[] = removedNodes.size === 0
      ? nodes
      : nodes.filter((node) => !removedNodes.has(node));
    const keptLinks: readonly ILink[] = removedLinks.size === 0
      ? links
      : links.filter((link) => !removedLinks.has(link));

    for (const node of keptNodes)
      for (const { relation, load } of carried.get(node) ?? [])
        node.burdens.push({ relation, bodies: members(load) });
    for (const { bodies, burdens } of keptNodes)
      for (
      const body of
      [...bodies, ...burdens.flatMap((
      one,
    ) => one.bodies)]
    )
      weighed.add(body);
    const numbers: Map<INode, number> = new Map();
    for (const node of keptNodes) {
      const { body, bodies, isAhead, bearing, burdens } = node;
      const contacts: readonly IContact[] = readContacts(bodies, bearing);
      let index: number;
      if (node.asked !== null) {
        index = node.asked;
      } else {
        const key: string = `${body}:${isAhead ? 1 : 0}`;
        const prior: number | undefined = lastGroup.get(key);
        if (
          prior !== undefined &&
          groups[prior]!.phases.at(-1)?.interval.end === interval.start
        ) {
          index = prior;
        } else {
          index =
            groups.push({ body, isLed: false, isAhead, until, phases: [] }) - 1;
          lastGroup.set(key, index);
        }
      }
      numbers.set(node, index);
      groups[index]!.phases.push({
        phase,
        interval,
        bodies,
        contacts,
        burdens,
      });
    }
    for (const { relation, a, b } of keptLinks) {
      const both: readonly [number, number] = [
        numbers.get(a)!,
        numbers.get(b)!,
      ];
      hold(relation, Math.min(...both), Math.max(...both), interval);
    }
  }
  for (const body of weighed)
    assumedMasses(staging.bodies[body]!.rig, passes).forEach((finding) => passes.tell({ ...finding, segments: ["bodies", body] }));
  return { success: true, value: { groups, holds } };

  /** Which step moves a body at a second. */
  function stepOf(body: number, interval: IAutoMovieMotionInterval): number {
    if (!indexedSteps) {
      indexedSteps = true;
      for (const [index, { stretches }] of steps.entries())
        for (const one of stretches) {
          const own = stretchesByBody.get(one.body);
          const entry = { step: index, from: one.from, to: one.to };
          if (own) own.push(entry);
          else stretchesByBody.set(one.body, [entry]);
        }
    }
    for (const one of stretchesByBody.get(body) ?? [])
      if (schedule.seconds[one.from]! < interval.end && interval.start < schedule.seconds[one.to]!)
        return one.step;
    return -1;
  }

  /** Note a hold, as one with that of the phase before. */
  function hold(
    relation: number,
    a: number,
    b: number,
    { start, end }: IAutoMovieMotionInterval,
  ): void {
    const key: string = `${relation}:${a}:${b}`;
    const before: number | undefined = lastHold.get(key);
    if (before !== undefined && holds[before]!.interval.end === start) {
      holds[before] = {
        relation,
        a,
        b,
        interval: { start: holds[before]!.interval.start, end },
      };
    } else {
      lastHold.set(key, holds.push({ relation, a, b, interval: { start, end } }) - 1);
    }
  }

  function tellWeight(body: number, tell: IPasses["tell"]): void {
    const { id } = staging.bodies[body]!;
    tell(
      stagingFinding({
        kind: "missing",
        severity: "warning",
        segments: ["bodies", body],
        value: id,
        expected: "A body that weighs something, or one that is fixed",
        reason: `Other bodies touch ${id}, and none of its links has a mass or a solid that tells one. It is taken to be held from outside.`,
        fix: "State the masses of its links, or state `fixed: true` when it is held from outside.",
      }),
    );
  }

  function tellBurden(
    body: number,
    bearers: readonly number[],
    { start, end }: IAutoMovieMotionInterval,
    tell: IPasses["tell"],
  ): void {
    const { id } = staging.bodies[body]!;
    const names: string = [...new Set(bearers.map((one) => staging.bodies[one]!.id))].join(
      " and ",
    );
    tell(
      stagingFinding({
        kind: "conflict",
        segments: ["bodies", body],
        value: id,
        expected: "A body that its bearers can push up, or one that is fixed",
        reason: `From ${start} s to ${end} s nothing bears ${id} but ${names}, and no contact between them can push it up. It goes its way as if they did.`,
        fix: "State `fixed: true` when it is held from outside, or let something bear it.",
      }),
    );
  }
}

type IContact = AutoMovieKinematicsMassMovement.IContact;

/** A relation between a group and something else, as the group sees it. */
interface IBond {
  readonly relation: number;

  /** Bodies on the other side that weight moves. Empty is the world or what is held from outside. */
  readonly others: readonly number[];
}

/** Merge incidence lists in phase order, keeping each occurrence once even across both ends of a bond. */
function incidentBonds(
  bodies: readonly number[],
  byBody: ReadonlyMap<number, readonly number[]>,
  begin: number,
  end: number,
): readonly number[] {
  if (begin === end) return [];
  if (end === begin + 1) return byBody.get(bodies[begin]!) ?? [];
  const middle = (begin + end) >>> 1;
  const a = incidentBonds(bodies, byBody, begin, middle);
  const b = incidentBonds(bodies, byBody, middle, end);
  if (!a.length) return b;
  if (!b.length) return a;
  const merged: number[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    const next = Math.min(a[i] ?? Infinity, b[j] ?? Infinity);
    merged.push(next);
    if (a[i] === next) ++i;
    if (b[j] === next) ++j;
  }
  return merged;
}

/** A group that is still being gathered. */
interface IOpenGroup extends Omit<IMassGroup, "phases"> {
  readonly phases: IMassGroup.IPhase[];
}

/** A mass in one phase, before it is known whether it is a group or lies on one. */
interface INode {
  readonly body: number;

  /** Its number among those that are asked, or `null` for one whose way is given. */
  readonly asked: number | null;

  /** Whether a later step moves it, so that its way is only the one before its solve. */
  readonly isAhead: boolean;

  readonly bodies: readonly number[];
  readonly bearing: IBond[];
  readonly burdens: IMassGroup.IBurden[];
}

/** A relation by which two nodes hold each other. */
interface ILink {
  readonly relation: number;
  readonly a: INode;
  readonly b: INode;
}

/** The last second that is finished of an asked time. */
function untilOf({ interval, until }: IMassAsked): number {
  return until ?? interval.end;
}

/** The phases with a length, divided where an asked time begins or ends or is finished inside of one, and at each push. */
function cutPhases(
  { phases }: IAutoMovieResolvedSchedule,
  asked: readonly IMassAsked[],
  pushes: IOutside.IActing["pushes"],
): readonly {
  readonly phase: number;
  readonly relations: Int32Array;
  readonly interval: IAutoMovieMotionInterval;
}[] {
  const uniqueCuts: Set<number> = new Set();
  for (const one of asked) {
    uniqueCuts.add(one.interval.start);
    uniqueCuts.add(untilOf(one));
    uniqueCuts.add(one.interval.end);
  }
  for (const { second } of pushes) uniqueCuts.add(second);
  const cuts: readonly number[] = [...uniqueCuts].sort((a, b) => a - b);
  let cursor: number = 0;
  const result: {
    readonly phase: number;
    readonly relations: Int32Array;
    readonly interval: IAutoMovieMotionInterval;
  }[] = [];
  for (let phase: number = 0; phase < phases.length; ++phase) {
    const { interval: { start, end }, relations } = phases[phase]!;
    while (cursor < cuts.length && cuts[cursor]! <= start) ++cursor;
    let prev: number = start;
    while (cursor < cuts.length && cuts[cursor]! < end) {
      const next: number = cuts[cursor]!;
      result.push({ phase, relations, interval: { start: prev, end: next } });
      prev = next;
      ++cursor;
    }
    if (prev < end)
      result.push({ phase, relations, interval: { start: prev, end } });
  }
  return result;
}

/** Some bodies with everything without joints that only they give a place. */
function withLoad(
  { staging }: ITimed,
  bodies: readonly number[],
  phaseHolders: readonly ITimed["holders"][number][],
): readonly number[] {
  const load: Set<number> = new Set(bodies);
  // Group members already arrive in ascending order from the solve plan.
  if (phaseHolders.length === 0) return bodies;
  const candidates: { readonly body: number; readonly others: readonly number[] }[] = [];
  for (const { body, relations } of phaseHolders) {
    if (
      load.has(body) ||
      staging.bodies[body]!.fixed ||
      relations.length === 0 ||
      staging.bodies[body]!.rig.links.some(({ count }) => count > 0)
    )
      continue;
    const others: readonly number[] = Array.from(relations).flatMap(
      (relation) =>
        staging.statements[relation]!.frames.slice(0, 2).flatMap(ownersOfFrame).filter(
          (one) => one !== body,
        ),
    );
    if (others.length > 0) candidates.push({ body, others });
  }
  for (let size: number = 0; size < load.size; ) {
    size = load.size;
    for (const { body, others } of candidates) {
      if (!load.has(body) && others.every((one) => load.has(one)))
        load.add(body);
    }
  }
  return load.size === bodies.length ? bodies : [...load].sort((a, b) => a - b);
}
