import type { ITimed } from "../leg-solving/ITimed";
import { findLed } from "../mass-leading/findLed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import type { IFlightAsked } from "./IFlightAsked";

/**
 * List the times in which the mass of a body moves and no relation holds the body, for each body
 * in order of time.
 *
 * Relations and bodies alone cut the phases. A flight can end within one, where a way or a base
 * takes the body over.
 */
export function flightsOf(
  timed: ITimed,
  sections: readonly IRootSection[],
): readonly IFlightAsked[] {
  const { staging, reads, schedule: { phases, seconds }, holders } = timed;
  /** The moment at a second, first one that belongs to a statement that moves the body. An addition leads nobody. */
  const momentAt = (second: number, body: number): number => {
    const own: readonly number[] = staging.statements.flatMap(
      ({ statement, from, to }, number) => (statement.type !== "addition" && reads.statements[number]!.may.some((
        one,
      ) => one.body === body)
        ? [from, to]
        : []),
    );
    return [...own, staging.bodies[body]!.from, staging.bodies[body]!.to, ...seconds.keys()].find(
      (moment) => seconds[moment] === second,
    )!;
  };
  const led = findLed(timed, sections);
  if (led.length === 0) return [];
  // The same body can fly more than once. Read its free phases once, in any holder order.
  const free: Map<number, Set<number>> = new Map();
  for (const { body, phase, relations } of holders) {
    if (relations.length !== 0) continue;
    const own = free.get(body);
    if (own === undefined) free.set(body, new Set([phase]));
    else own.add(phase);
  }
  return led.flatMap((
    { body, interval: led },
  ): readonly IFlightAsked[] => {
    const flights: IFlightAsked[] = [];
    const own = free.get(body);
    if (own === undefined) return flights;
    for (const [phase, one] of phases.entries()) {
      if (!own.has(phase) || !overlapInTime(one.interval, led)) continue;
      const start: number = Math.max(one.interval.start, led.start);
      const end: number = Math.min(one.interval.end, led.end);
      if (!(start < end)) continue;
      const to: number = end === one.interval.end ? one.to : momentAt(end, body);
      const before: IFlightAsked | undefined = flights.at(-1);
      if (before !== undefined && before.interval.end === start)
        flights[flights.length - 1] = { ...before, to, interval: { start: before.interval.start, end } };
      else flights.push({ body, phase, from: start === one.interval.start ? one.from : momentAt(start, body), to, interval: { start, end } });
    }
    return flights;
  });
}
