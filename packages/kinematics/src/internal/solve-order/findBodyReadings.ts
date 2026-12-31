import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { pushedBodies } from "../least-work/pushedBodies";
import { listUnknowns } from "../staging-reading/listUnknowns";
import type { IActiveSet } from "./IActiveSet";
import type { IAdditionSides } from "./IAdditionSides";
import type { IBodyReading } from "./IBodyReading";
import type { IBodyReadings } from "./IBodyReadings";
import type { IContactWait } from "./IContactWait";
import type { ISetReadings } from "./ISetReadings";
import { activeSets } from "./activeSets";
import { additionSides } from "./additionSides";
import { beginsAsItIs } from "./beginsAsItIs";
import { frameBodies } from "./frameBodies";
import { hangingMoments } from "./hangingMoments";
import { keptUnknowns } from "./keptUnknowns";
import { listTimes } from "./listTimes";
import type { prepareSets } from "./prepareSets";

/**
 * Tell which bodies need the movement of which others, and when.
 *
 * Every set of statements that holds at one time is ordered with all bodies open. What acts
 * on a body changes it only behind the moment at which it begins. What hangs on a contact
 * whose second is still to be found is left out, as if nobody came.
 *
 * @param sets Who needs whom under any set of statements of this staging.
 */
export function findBodyReadings(
  { staging, schedule, reads, open: contacts, requests = [] }: AutoMovieKinematicsStretchOrder.IProps,
  { roots, ways, groups, read: readOnce }: ReturnType<typeof prepareSets>,
): IBodyReadings {
  const { bodies, statements } = staging;
  const { seconds } = schedule;
  const intervals: readonly (IAutoMovieMotionInterval | null)[] = listTimes(
    staging,
    schedule,
  );
  const late: ReadonlySet<number> = new Set<number>(
    Array.from(statements.keys()).filter((one: number): boolean =>
      beginsAsItIs(statements[one]!, reads.statements[one]!, seconds),
    ),
  );
  const hanging: readonly ReadonlySet<number>[] = contacts.map(
    ({ moment }): ReadonlySet<number> => hangingMoments(staging, moment),
  );
  const isHanging = ({ from }: IAutoMovieResolvedStatement): boolean => hanging.some(
    (one): boolean => one.has(from),
  );

  const readings: IBodyReading[] = [];
  const movedFor: Map<number, readonly number[]> = new Map<number, readonly number[]>();
  addStarts();
  addInfluences();
  addAhead();
  const scheduled = intervals.map((
    one,
    statement: number,
  ): IAutoMovieMotionInterval | null =>
    (statements[statement]!.statement.type === "influence" || isHanging(statements[statement]!) ? null : one));
  // Starts and pushes have their own edges. A single body cannot read a
  // different one in its component, but a loose request can need its movers.
  if (groups === null) {
    if (requests.some(({ readers, held }) => readers.length || held?.length))
      addSets(activeSets(scheduled, late));
  } else {
    const requested = new Set<number>();
    for (const request of requests) {
      for (const number of request.readers) requested.add(number);
      for (const { statement } of request.held ?? []) requested.add(statement);
    }
    // Components with precisely the same cuts still need only one sweep.
    const calendars = new Map<string, number[]>();
    for (const { bodies: participants, statements: numbers } of groups) {
      if (!numbers.length || (participants.length <= 1 && !numbers.some((n) => requested.has(n)))) continue;
      const cuts = new Set<number>();
      for (const number of numbers) {
        const interval = scheduled[number];
        if (!interval) continue;
        cuts.add(interval.start);
        cuts.add(interval.end);
      }
      if (!cuts.size) continue;
      const key = [...cuts].sort((a, b) => a - b).join();
      let rows = calendars.get(key);
      if (!rows) calendars.set(key, rows = []);
      for (const number of numbers) rows.push(number);
    }
    for (const rows of calendars.values()) {
      const numbers = Int32Array.from(rows).sort();
      addSets(activeSets(Array.from(numbers, (number) => scheduled[number]!), late, numbers));
    }
  }
  requests.forEach(addRequest);
  return { readings, waits: contacts.map(waitFor) };

  /** What begins together is placed from the declared starts, without a movement. */
  function addStarts(): void {
    bodies.forEach(({ start, from }, reader: number): void => {
      const second: number = seconds[from]!;
      if (start === null) return;
      for (const body of frameBodies(start.in))
        if (seconds[bodies[body]!.from] !== second)
          readings.push({ reader, body, from: second, to: second, closed: true, at: null, mutual: false });
    });
  }

  /**
   * A push is read once, and changes all that comes behind it.
   *
   * It asks nothing of a pose, so it reads no unknown. The links at which its frames end tell
   * whose movement it takes.
   */
  function addInfluences(): void {
    statements.forEach((
      one: IAutoMovieResolvedStatement,
      statement: number,
    ): void => {
      const interval: IAutoMovieMotionInterval | null = intervals[statement]!;
      if (
        one.statement.type !== "influence" || interval === null || isHanging(one)
      )
        return;
      const { start, end } = interval;
      const pushed: ReadonlySet<number> = new Set<number>(pushedBodies(one));
      const read: ReadonlySet<number> = new Set<number>(reads.statements[statement]!.ends.map((
        { body },
      ): number => body));
      for (const reader of pushed) for (const body of read) {
        if (body === reader) continue;
        const last: number = start < end ? end : seconds[bodies[reader]!.to]!;
        readings.push({ reader, body, from: start, to: last, closed: false, at: start < end ? null : start, mutual: start < end && pushed.has(body) });
      }
    });
  }

  /**
   * What is ahead of the law of an addition needs those that the law reads beyond its own end,
   * no further than they last. A body is cut at moments alone, so they are read up to the
   * next one.
   */
  function addAhead(): void {
    statements.forEach((
      one: IAutoMovieResolvedStatement,
      statement: number,
    ): void => {
      const interval: IAutoMovieMotionInterval | null = intervals[statement]!;
      const sides: IAdditionSides | null = additionSides(staging, statement);
      if (
        sides === null || sides.ahead === 0 || interval === null || isHanging(one)
      )
        return;
      const needed: number = interval.end + sides.ahead;
      let next: number = Infinity;
      for (const second of seconds) if (second >= needed && second < next) next = second;
      for (const reader of sides.changed) for (const body of sides.read) {
        if (body === reader) continue;
        const stated: number = seconds[bodies[body]!.to]!;
        const last: number = stated < Infinity ? stated : seconds[1]!;
        const at: number = Math.min(last, next);
        readings.push({ reader, body, from: interval.start, to: interval.end, closed: true, at, mutual: false });
      }
    });
  }

  /** Join what is read in one set after another to one reading. */
  function addSets(sets: readonly IActiveSet[]): void {
    const seen: Set<number> = new Set<number>();
    let running: Map<string, IBodyReading> = new Map<string, IBodyReading>();
    for (const set of sets) {
      if (!set.statements.length) {
        readings.push(...running.values());
        running.clear();
        continue;
      }
      const now: ISetReadings = readOnce(set.statements);
      const next: Map<string, IBodyReading> = new Map<string, IBodyReading>();
      now.reads.forEach((others, reader: number): void => {
        for (const body of others) {
          const mutual: boolean = now.together(reader, body);
          const before: IBodyReading | undefined = running.get(
            `${reader} ${body}`,
          );
          next.set(
            `${reader} ${body}`,
            before === undefined
              ? {
                  reader,
                  body,
                  from: set.start,
                  to: set.end,
                  closed: set.start === set.end,
                  at: null,
                  mutual,
                }
              : { ...before, to: set.end, mutual: before.mutual && mutual },
          );
        }
      });
      for (const [pair, reading] of running)
        if (next.has(pair) === false) readings.push(reading);
      running = next;
      for (const statement of set.statements) if (seen.has(statement) === false) {
        seen.add(statement);
        movedFor.set(statement, now.movers.get(statement) ?? []);
        addKept(statement, set, now);
      }
    }
    readings.push(...running.values());
  }

  /** Loose things read what leads them all the time, and what moves for a statement on them reads them while it holds. */
  function addRequest(
    { leaders, readers, held, from, to }: AutoMovieKinematicsStretchOrder.IRequest,
    request: number,
  ): void {
    const own: number = bodies.length + request;
    const end: number = seconds[to]! < Infinity ? seconds[to]! : seconds[1]!;
    for (const body of leaders)
      readings.push({ reader: own, body, from: seconds[from]!, to: end, closed: true, at: null, mutual: false });
    // The reading belongs to the part of the run containing the named
    // moment. Waiting for the piece at the goal itself can end too early.
    for (const { statement, moment } of held ?? []) {
      const interval = intervals[statement];
      if (!interval || isHanging(statements[statement]!)) continue;
      for (const reader of movedFor.get(statement) ?? [])
        readings.push({
          reader, body: own, from: interval.start, to: interval.end,
          closed: !late.has(statement), at: seconds[moment]!, mutual: false, preview: true,
        });
    }
    for (const statement of readers) {
      const interval: IAutoMovieMotionInterval | null = intervals[statement]!;
      const one: IAutoMovieResolvedStatement = statements[statement]!;
      if (interval === null || isHanging(one)) continue;
      for (
        const reader of
        one.statement.type === "influence" ? pushedBodies(one) : (movedFor.get(statement) ?? [])
      )
        readings.push({ reader, body: own, from: interval.start, to: interval.end, closed: late.has(statement) === false, at: null, mutual: false });
    }
  }

  /** What a statement keeps from before, or from an independent moving target. */
  function addKept(
    statement: number,
    { start, end }: IActiveSet,
    { together, movers }: ISetReadings,
  ): void {
    for (const value of reads.statements[statement]!.values) {
      const second: number = seconds[value.moment]!;
      if (second > start && (second === Infinity || value.of.type !== "frame" ||
        statements[statement]!.statement.type !== "goal")) continue;
      for (
        const { body, coordinates } of
        listUnknowns(roots, keptUnknowns(staging, roots, ways, reads, statement, value))
      )
        for (const reader of movers.get(statement) ?? [])
          // A fixed root does not fix the tip of a moving chain.
          if (!together(reader, body) && (second <= start || !bodies[body]!.fixed || coordinates.length > 0))
            readings.push({
              reader, body, from: start, to: end, closed: start === end, at: second, mutual: false,
              ...(second > start && { preview: true }),
            });
    }
  }

  /** Tell who goes to a contact, and what stands behind it. */
  function waitFor(
    { moment, from, to }: AutoMovieKinematicsStretchOrder.IOpen,
    contact: number,
  ): IContactWait {
    const second: number = seconds[moment]!;
    const { together, movers }: ISetReadings = readOnce(
      Int32Array.from(
        Array.from(intervals.keys()).filter((one: number): boolean => {
          const interval: IAutoMovieMotionInterval | null = intervals[one]!;
          return interval !== null && interval.start <= second && second <= interval.end && (late.has(one) === false || interval.start < second);
        }),
      ),
    );
    const pairs: Map<string, IContactWait["goers"][number]> = new Map<string, IContactWait["goers"][number]>();
    statements.forEach((
      one: IAutoMovieResolvedStatement,
      statement: number,
    ): void => {
      if (one.from !== moment) return;
      for (const reader of movers.get(statement) ?? []) for (
        const { body } of
        reads.statements[statement]!.unknowns
      ) {
        if (body === reader) continue;
        if (!together(body, reader))
          pairs.set(`${reader} ${body}`, { reader, body });
        // Two that go to each other are one solve there, and nobody waits for the other.
        else for (const [a, b] of [[reader, body], [body, reader]] as const)
          readings.push({ reader: a, body: b, from: second, to: second, closed: true, at: null, mutual: true });
      }
    });
    const goers: IContactWait["goers"] = Array.from(pairs.values()).sort(
      (a, b): number => a.reader - b.reader || a.body - b.body,
    );
    const behind: Map<string, IContactWait["behind"][number]> = new Map<string, IContactWait["behind"][number]>();
    const add = (body: number, at: number): void => {
      if (
        hanging[contact]!.has(at) &&
        goers.some(({ reader }): boolean => reader === body) === false
      )
        behind.set(`${body} ${at}`, { body, second: seconds[at]! });
    };
    statements.forEach((
      one: IAutoMovieResolvedStatement,
      statement: number,
    ): void => {
      for (const body of reads.statements[statement]!.changes)
        for (
        const at of
        [one.from, one.to]
      )
        add(body, at);
    });
    bodies.forEach((one, body: number): void => {
      for (const at of [one.from, one.to]) add(body, at);
    });
    return {
      from: seconds[from]!,
      to: seconds[to]!,
      goers,
      behind: Array.from(behind.values()).sort(
        (a, b): number => a.body - b.body || a.second - b.second,
      ),
    };
  }
}
