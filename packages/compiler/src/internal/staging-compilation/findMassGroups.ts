import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsMassMovement } from "@automovie/kinematics";

import type { IMassAsked } from "./IMassAsked";
import type { IMassGroup } from "./IMassGroup";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { canBear } from "./canBear";
import { findLed } from "./findLed";
import { ownersOfFrame } from "./ownersOfFrame";
import { stagingFinding } from "./stagingFinding";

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

/** A thing on a known way as one group feels it. */
interface ILean {
  readonly relation: number;
  readonly group: number;
  readonly contact: IContact | undefined;
}

/**
 * Tell whose common mass one step moves, what bears each, and which of them hold each other.
 *
 * A body on the other side of a relation counts by what the author states of it. One that is
 * fixed is held from outside, also on a way, and bears like the ground does. One that is moved
 * in the same step shares a force that nobody knows yet. One that an earlier step has finished
 * bears too. Any other one on a way of its own is borne, because nothing but its bearers takes
 * its weight. When it leans on more than one, it becomes a group whose way is given, so that
 * all share its weight.
 *
 * @param asked The bodies whose mass is moved, or whose balance is asked on a known way.
 * @param pieces The movement with the first ways of this step. Contacts are read from it.
 */
export function findMassGroups(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  step: number,
  asked: readonly IMassAsked[],
): IAutoMovieStagingResult<{ readonly groups: readonly IMassGroup[]; readonly holds: readonly IMassGroup.IHold[] }> {
  const { passes, staging, reads, schedule, steps } = timed;
  const all: readonly IMovement.ILed[] = findLed(timed);
  const groups: IOpenGroup[] = asked.map(({ body, isLed }) => ({ body, isLed, phases: [] }));
  const holds: IMassGroup.IHold[] = [];

  for (const { phase, relations, interval } of cutPhases(schedule, asked)) {
    const middle: number = (interval.start + interval.end) / 2;
    const now: readonly number[] = [...asked.keys()].filter(
      (index) => asked[index]!.interval.start < middle && middle < asked[index]!.interval.end,
    );
    if (now.length === 0) continue;
    const order: IAutoMovieStagingResult<IAutoMovieResolvedOrder> = passes.orderSolve({
      staging, reads, active: activeAt(staging, schedule.seconds, middle), open: null, rows: new Int32Array(0),
    });
    if (!order.success) return order;
    const bodiesOf = (body: number): readonly number[] => [...(order.value.masses.find((group) => group.includes(body)) ?? [body])];
    const isLed = (body: number): boolean =>
      all.some((one) => one.body === body && one.interval.start < middle && middle < one.interval.end);
    const bondsOf = (bodies: readonly number[]): readonly IBond[] =>
      Array.from(relations).flatMap((relation): readonly IBond[] => {
        const sides: readonly (readonly number[])[] = staging.statements[relation]!.frames.slice(0, 2).map(ownersOfFrame);
        const own: readonly boolean[] = sides.map((side) => side.some((body) => bodies.includes(body)));
        if (own[0] === own[1]) return [];
        return [{ relation, others: sides[own[0] ? 1 : 0]!.filter((body) => !staging.bodies[body]!.fixed) }];
      });
    const readContacts = (bodies: readonly number[], bonds: readonly IBond[]): IAutoMovieStagingResult<readonly IContact[]> => {
      if (bonds.length === 0) return { success: true, value: [] };
      const narrowed: IAutoMovieResolvedSchedule = {
        ...schedule,
        phases: schedule.phases.map((one, number) =>
          number === phase ? { ...one, interval, relations: Int32Array.from(bonds, ({ relation }) => relation) } : one,
        ),
      };
      return passes.readContacts({ staging, schedule: narrowed, pieces, bodies: Int32Array.from(bodies), phase });
    };

    const own: ReadonlyMap<number, readonly number[]> = new Map(
      now.map((index) => {
        const { body, isLed: moves } = asked[index]!;
        return [index, moves ? bodiesOf(body) : withLoad(timed, [body], phase)];
      }),
    );
    const groupOf = (body: number): number | undefined => now.find((index) => own.get(index)!.includes(body));
    const leaning: Map<number, ILean[]> = new Map();
    for (const index of now) {
      const bodies: readonly number[] = own.get(index)!;
      const bearing: IBond[] = [];
      const borne: IBond[] = [];
      for (const bond of bondsOf(bodies)) {
        const other: number | undefined = bond.others[0];
        const beside: number | undefined = other === undefined ? undefined : groupOf(other);
        if (other === undefined) bearing.push(bond);
        else if (beside !== undefined) {
          if (index < beside) hold(bond.relation, index, beside, interval);
        } else if (!isLed(other)) borne.push(bond);
        // One that a later step moves reads this group, and its weight is not known here.
        else if (stepOf(other, middle) < step) bearing.push(bond);
      }
      const read: IAutoMovieStagingResult<readonly IContact[]> = readContacts(bodies, [...bearing, ...borne]);
      if (!read.success) return read;
      groups[index]!.phases.push({
        phase,
        interval,
        bodies,
        contacts: read.value.filter(({ at }) => !borne.some(({ relation }) => relation === at.relation)),
        burdens: [],
      });
      for (const { relation, others } of borne)
        leaning.set(others[0]!, [
          ...(leaning.get(others[0]!) ?? []),
          { relation, group: index, contact: read.value.find(({ at }) => at.relation === relation) },
        ]);
    }

    for (const [body, bearers] of leaning) {
      if (staging.bodies[body]!.rig.mass === null) return refuseWeight(body);
      const bodies: readonly number[] = withLoad(timed, bodiesOf(body), phase);
      const taken: ReadonlySet<number> = new Set(bearers.map(({ relation }) => relation));
      const beside: readonly IBond[] = bondsOf(bodies).filter(
        ({ relation, others }) => !taken.has(relation) && !(others[0] !== undefined && isLed(others[0])),
      );
      const contacts: IAutoMovieStagingResult<readonly IContact[]> = readContacts(bodies, beside);
      if (!contacts.success) return contacts;
      if (beside.length === 0) {
        const known: readonly IContact[] = bearers.flatMap(({ contact }) => (contact === undefined ? [] : [contact]));
        const isBorne: IAutoMovieStagingResult<boolean> =
          known.length < bearers.length ? { success: true, value: true } : canBear(timed, pieces, bodies, known, interval);
        if (!isBorne.success) return isBorne;
        if (!isBorne.value) return refuseBurden(body, bearers.map(({ group }) => groups[group]!.body), interval);
        if (new Set(bearers.map(({ group }) => group)).size === 1) {
          const { phases } = groups[bearers[0]!.group]!;
          const last: IMassGroup.IPhase = phases.pop()!;
          phases.push({ ...last, burdens: [...last.burdens, { relation: bearers[0]!.relation, bodies }] });
          continue;
        }
      }
      let index: number = groups.findIndex(
        (one, number) => number >= asked.length && one.body === body && one.phases.at(-1)?.interval.end === interval.start,
      );
      if (index === -1) index = groups.push({ body, isLed: false, phases: [] }) - 1;
      groups[index]!.phases.push({ phase, interval, bodies, contacts: contacts.value, burdens: [] });
      for (const { relation, group } of bearers) hold(relation, group, index, interval);
    }
  }
  return { success: true, value: { groups, holds } };

  /** Which step moves a body at a second. */
  function stepOf(body: number, second: number): number {
    return steps.findIndex(({ stretches }) =>
      stretches.some((one) => one.body === body && schedule.seconds[one.from]! <= second && second <= schedule.seconds[one.to]!),
    );
  }

  /** Note a hold, as one with that of the phase before. */
  function hold(relation: number, a: number, b: number, { start, end }: IAutoMovieMotionInterval): void {
    const before: number = holds.findIndex(
      (one) => one.relation === relation && one.a === a && one.b === b && one.interval.end === start,
    );
    if (before === -1) holds.push({ relation, a, b, interval: { start, end } });
    else holds[before] = { relation, a, b, interval: { start: holds[before]!.interval.start, end } };
  }

  function refuseWeight(body: number): IAutoMovieStagingResult<never> {
    const { id } = staging.bodies[body]!;
    return {
      success: false,
      value: null,
      errors: [
        stagingFinding({
          kind: "missing",
          segments: ["bodies", body],
          value: id,
          expected: "A body whose links all state a mass, or one that is fixed",
          reason: `Other bodies bear ${id}, and nobody says how heavy it is.`,
          fix: "State the masses of its links, or state `fixed: true` when it is held from outside.",
        }),
      ],
    };
  }

  function refuseBurden(body: number, bearers: readonly number[], { start, end }: IAutoMovieMotionInterval): IAutoMovieStagingResult<never> {
    const { id } = staging.bodies[body]!;
    const names: string = [...new Set(bearers.map((one) => staging.bodies[one]!.id))].join(" and ");
    return {
      success: false,
      value: null,
      errors: [
        stagingFinding({
          kind: "conflict",
          segments: ["bodies", body],
          value: id,
          expected: "A body that its bearers can push up, or one that is fixed",
          reason: `From ${start} s to ${end} s nothing bears ${id} but ${names}, and no contact between them can push it up.`,
          fix: "State `fixed: true` when it is held from outside, or let something bear it.",
        }),
      ],
    };
  }
}

/** The phases with a length, divided where an asked time begins or ends inside of one. */
function cutPhases(
  { phases }: IAutoMovieResolvedSchedule,
  asked: readonly IMassAsked[],
): readonly {
  readonly phase: number;
  readonly relations: Int32Array;
  readonly interval: IAutoMovieMotionInterval;
}[] {
  const cuts: readonly number[] = asked.flatMap(({ interval }) => [interval.start, interval.end]);
  return phases.flatMap(({ interval: { start, end }, relations }, phase) => {
    const borders: readonly number[] = [
      ...new Set([start, ...cuts.filter((second) => start < second && second < end), end]),
    ].sort((a, b) => a - b);
    return borders.slice(1).map((next, index) => ({ phase, relations, interval: { start: borders[index]!, end: next } }));
  });
}

/** Some bodies with everything without joints that only they give a place. */
function withLoad({ staging, holders }: ITimed, bodies: readonly number[], phase: number): readonly number[] {
  const load: Set<number> = new Set(bodies);
  for (let size: number = 0; size < load.size; ) {
    size = load.size;
    for (const { body, phase: held, relations } of holders) {
      if (held !== phase || load.has(body) || staging.bodies[body]!.fixed || relations.length === 0) continue;
      if (staging.bodies[body]!.rig.links.some(({ count }) => count > 0)) continue;
      const others: readonly number[] = Array.from(relations).flatMap((relation) =>
        staging.statements[relation]!.frames.slice(0, 2).flatMap(ownersOfFrame).filter((one) => one !== body),
      );
      if (others.length > 0 && others.every((one) => load.has(one))) load.add(body);
    }
  }
  return [...load].sort((a, b) => a - b);
}
