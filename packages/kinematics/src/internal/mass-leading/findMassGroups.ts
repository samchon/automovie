import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { findingsOf } from "../finding-placing/findingsOf";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { tellAt } from "../finding-placing/tellAt";
import { activeAt } from "../frame-moving/activeAt";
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
 */
export function findMassGroups(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  step: number,
  asked: readonly IMassAsked[],
  { influences }: IOutside = EMPTY_OUTSIDE,
): IAutoMovieStagingResult<{ readonly groups: readonly IMassGroup[]; readonly holds: readonly IMassGroup.IHold[] }> {
  const { passes, staging, reads, schedule, steps } = timed;
  const weighed: Set<number> = new Set();
  const all: readonly IMovement.ILed[] = findLed(timed);
  const simulated: ReturnType<typeof simulatedIn> = simulatedIn(timed);
  const until: number = Math.max(...asked.map(untilOf));
  const groups: IOpenGroup[] = asked.map((one) => ({
    body: one.body,
    isLed: one.isLed,
    isAhead: false,
    until: untilOf(one),
    phases: [],
  }));
  const holds: IMassGroup.IHold[] = [];

  for (
    const { phase, relations, interval } of
    cutPhases(schedule, asked, influences.pushes)
  ) {
    const loose = simulated.find((one) => one.phase === phase);
    const isLoose = (relation: number): boolean => loose?.relations.includes(relation) ??
      false;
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
    const active = activeAt(staging, schedule.seconds, middle);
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
    const isApart = (body: number): boolean => loose?.bodies.includes(body) ??
      false;
    const bodiesOf = (body: number): readonly number[] =>
      Array.from(order.value.masses.find((group) => group.includes(body)) ?? [body]).filter(
        (one) => one === body || !isApart(one),
      );
    const isLed = (body: number): boolean =>
      all.some((one) => one.body === body && overlaps(one.interval));
    const bondsOf = (bodies: readonly number[]): readonly IBond[] =>
      Array.from(relations).flatMap((relation): readonly IBond[] => {
        // What a run holds comes back as its load.
        if (isLoose(relation)) return [];
        const sides: readonly (readonly number[])[] = staging.statements[relation]!.frames.slice(0, 2).map(ownersOfFrame);
        const own: readonly boolean[] = sides.map((side) => side.some((body) => bodies.includes(body)));
        if (own[0] === own[1]) return [];
        return [{ relation, others: sides[own[0] ? 1 : 0]!.filter((body) => !staging.bodies[body]!.fixed) }];
      });
    const readContacts = (
      bodies: readonly number[],
      bonds: readonly IBond[],
    ): readonly IContact[] => {
      if (bonds.length === 0) return [];
      const narrowed: IAutoMovieResolvedSchedule = {
        ...schedule,
        phases: schedule.phases.map((one, number) =>
          number === phase
            ? {
                ...one,
                interval,
                relations: Int32Array.from(bonds, ({ relation }) => relation),
              }
            : one,
        ),
      };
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

    const nodes: INode[] = now.map((index) => {
      const { body, isLed: moves } = asked[index]!;
      return {
        body,
        asked: index,
        isAhead: false,
        bodies: moves
          ? bodiesOf(body)
          : withLoad(timed, [body], phase).filter((one) => !isApart(one)),
        bearing: [],
        burdens: [],
      };
    });
    let links: readonly ILink[] = [];
    // The list grows by what lies on its members, so each of them is looked at once.
    for (const node of nodes)
      for (const bond of bondsOf(node.bodies)) {
        const other: number | undefined = bond.others[0];
        const beside: INode | undefined = other === undefined
          ? undefined
          : nodes.find(({ bodies }) => bodies.includes(other));
        if (
          other === undefined ||
          (beside === undefined &&
          isLed(other) &&
          stepOf(other, interval) < step)
        )
          node.bearing.push(bond);
        else if (beside === undefined) {
          if (!isWeighed(staging.bodies[other]!.rig)) {
            tellWeight(other, tell);
            node.bearing.push(bond);
            continue;
          }
          const next: INode = {
            body: other,
            asked: null,
            isAhead: isLed(other),
            bodies: withLoad(timed, bodiesOf(other), phase).filter(
              (one) => !isApart(one),
            ),
            bearing: [],
            burdens: [],
          };
          nodes.push(next);
          links = [...links, { relation: bond.relation, a: node, b: next }];
        } else if (!links.some(({ relation }) => relation === bond.relation))
          links = [...links, { relation: bond.relation, a: node, b: beside }];
      }

    // From the outermost inward, so what lies on a burden is a part of it.
    for (const node of [...nodes].reverse()) {
      if (node.asked !== null || node.bearing.length > 0) continue;
      const bodies: readonly number[] = [...node.bodies, ...node.burdens.flatMap((
        burden,
      ) => burden.bodies)].sort(
        (a, b) => a - b,
      );
      const own: readonly ILink[] = links.filter(
        ({ a, b }) => a === node || b === node,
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
                bodies,
                known,
                interval,
              );
        if (!isBorne.success) return isBorne;
        if (!isBorne.value)
          tellBurden(node.body, bearers.map(({ body }) => body), interval, tell);
      }
      if (bearers.length > 1) continue;
      bearers[0]!.burdens.push({ relation: own[0]!.relation, bodies });
      nodes.splice(nodes.indexOf(node), 1);
      links = links.filter((link) => !own.includes(link));
    }

    for (const { bodies, burdens } of nodes)
      for (
      const body of
      [...bodies, ...burdens.flatMap((
      one,
    ) => one.bodies)]
    )
      weighed.add(body);
    const numbers: Map<INode, number> = new Map();
    for (const node of nodes) {
      const { body, bodies, isAhead, bearing, burdens } = node;
      const contacts: readonly IContact[] = readContacts(bodies, bearing);
      let index: number =
        node.asked ??
        groups.findIndex(
          (one, number) =>
            number >= asked.length && one.body === body && one.isAhead === isAhead && one.phases.at(-1)?.interval.end === interval.start,
        );
      if (index === -1)
        index =
          groups.push({ body, isLed: false, isAhead, until, phases: [] }) - 1;
      numbers.set(node, index);
      groups[index]!.phases.push({
        phase,
        interval,
        bodies,
        contacts,
        burdens,
      });
    }
    for (const { relation, a, b } of links) {
      const both: readonly [number, number] = [
        numbers.get(a)!,
        numbers.get(b)!,
      ];
      hold(relation, Math.min(...both), Math.max(...both), interval);
    }
  }
  for (const body of weighed)
    assumedMasses(passes, staging.bodies[body]!.rig).forEach((finding) => passes.tell({ ...finding, segments: ["bodies", body] }));
  return { success: true, value: { groups, holds } };

  /** Which step moves a body at a second. */
  function stepOf(body: number, interval: IAutoMovieMotionInterval): number {
    return steps.findIndex(({ stretches }) =>
      stretches.some(
        (one) => one.body === body && schedule.seconds[one.from]! < interval.end && interval.start < schedule.seconds[one.to]!,
      ),
    );
  }

  /** Note a hold, as one with that of the phase before. */
  function hold(
    relation: number,
    a: number,
    b: number,
    { start, end }: IAutoMovieMotionInterval,
  ): void {
    const before: number = holds.findIndex(
      (one) => one.relation === relation && one.a === a && one.b === b && one.interval.end === start,
    );
    if (before === -1) holds.push({ relation, a, b, interval: { start, end } });
    else holds[before] =
      { relation, a, b, interval: { start: holds[before]!.interval.start, end } };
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
  const cuts: readonly number[] = [
    ...asked.flatMap((one) => [one.interval.start, untilOf(one), one.interval.end]),
    ...pushes.map(({ second }) => second),
  ];
  return phases.flatMap(({ interval: { start, end }, relations }, phase) => {
    const borders: readonly number[] = [
      ...new Set([start, ...cuts.filter((second) => start < second && second < end), end]),
    ].sort((a, b) => a - b);
    return borders.slice(1).map((next, index) => ({ phase, relations, interval: { start: borders[index]!, end: next } }));
  });
}

/** Some bodies with everything without joints that only they give a place. */
function withLoad(
  { staging, holders }: ITimed,
  bodies: readonly number[],
  phase: number,
): readonly number[] {
  const load: Set<number> = new Set(bodies);
  for (let size: number = 0; size < load.size; ) {
    size = load.size;
    for (const { body, phase: held, relations } of holders) {
      if (
        held !== phase ||
        load.has(body) ||
        staging.bodies[body]!.fixed ||
        relations.length === 0
      )
        continue;
      if (staging.bodies[body]!.rig.links.some(({ count }) => count > 0))
        continue;
      const others: readonly number[] = Array.from(relations).flatMap(
        (relation) =>
          staging.statements[relation]!.frames.slice(0, 2).flatMap(ownersOfFrame).filter(
            (one) => one !== body,
          ),
      );
      if (others.length > 0 && others.every((one) => load.has(one)))
        load.add(body);
    }
  }
  return [...load].sort((a, b) => a - b);
}
