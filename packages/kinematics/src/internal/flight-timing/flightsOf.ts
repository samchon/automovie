import type { ITimed } from "../leg-solving/ITimed";
import { findLed } from "../mass-leading/findLed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { firstPhaseEndingAfter } from "../schedule-setting/firstPhaseEndingAfter";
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
  bodies?: ReadonlySet<number>,
): readonly IFlightAsked[] {
  const { staging, reads, schedule: { phases, seconds }, holders } = timed;
  const scopedSections: readonly IRootSection[] =
    bodies === undefined
      ? sections
      : sections.filter(({ body }) => bodies.has(body));
  const led = findLed(timed, scopedSections);
  if (led.length === 0) return [];
  let moments: Map<number, Map<number, number>> | undefined;
  let other: Map<number, number> | undefined;
  // The same body can fly more than once. Read its free phases once, in any holder order.
  const free: Map<number, Set<number>> = new Map();
  for (const { body, phase, relations } of holders) {
    if (relations.length !== 0 || (bodies !== undefined && !bodies.has(body)))
      continue;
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
    const first: number = firstPhaseEndingAfter(phases, led.start);
    for (let phase: number = first; phase < phases.length; ++phase) {
      const one = phases[phase]!;
      const { interval } = one;
      if (interval.start >= led.end) break;
      if (!own.has(phase)) continue;
      const start: number = Math.max(interval.start, led.start);
      const end: number = Math.min(interval.end, led.end);
      const lasting = start < end;
      if (!lasting) continue;
      const to: number = end === interval.end ? one.to : momentAt(end, body);
      const before: IFlightAsked | undefined = flights.at(-1);
      if (before !== undefined && before.interval.end === start)
        flights[flights.length - 1] = { ...before, to, interval: { start: before.interval.start, end } };
      else flights.push({ body, phase, from: start === interval.start ? one.from : momentAt(start, body), to, interval: { start, end } });
    }
    return flights;
  });

  /** Only a clipped phase needs a name. Prefer the first moving statement, then the body, then any moment. */
  function momentAt(second: number, body: number): number {
    if (moments === undefined) {
      moments = new Map();
      for (const one of led)
        if (!moments.has(one.body)) moments.set(one.body, new Map());
      for (
        const [index, { statement, from, to }] of
        staging.statements.entries()
      ) {
        if (statement.type === "addition") continue;
        for (const part of reads.statements[index]!.may) {
          const names = moments.get(part.body);
          if (names === undefined) continue;
          if (!names.has(seconds[from]!)) names.set(seconds[from]!, from);
          if (!names.has(seconds[to]!)) names.set(seconds[to]!, to);
        }
      }
    }
    const known = moments.get(body)!.get(second);
    if (known !== undefined) return known;
    const { from, to } = staging.bodies[body]!;
    if (seconds[from] === second) return from;
    if (seconds[to] === second) return to;
    if (other === undefined) {
      other = new Map();
      for (const [moment, at] of seconds.entries())
        if (!other.has(at)) other.set(at, moment);
    }
    return other.get(second)!;
  }
}
