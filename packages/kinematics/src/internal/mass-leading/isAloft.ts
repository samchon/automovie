import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { findLed } from "./findLed";

/**
 * Whether nothing bears a body in one phase, not even through the bodies that it touches.
 *
 * Two bodies that meet between their supports push each other and nothing else, so both still fall.
 * The ground, a thing that is held from outside and one that goes a way of its own bear what touches them.
 *
 * @param phase Number of the phase in the schedule.
 */
export function isAloft(timed: ITimed, body: number, phase: number): boolean {
  const { staging, schedule } = timed;
  const { relations, interval: { start, end } } = schedule.phases[phase]!;
  const touched: Set<number> = new Set([body]);
  const middle: number = (start + end) / 2;
  let led: ReturnType<typeof findLed> | undefined;
  // The set grows while it is walked through, so each body is looked at once.
  for (const one of touched)
    for (const relation of relations) {
      const sides: readonly (readonly number[])[] = staging.statements[relation]!.frames.slice(0, 2).map(
        ownersOfFrame,
      );
      if (!sides.some((side) => side.includes(one))) continue;
      for (const side of sides) {
        if (side.length === 0) return false;
        for (const other of side) {
          if (touched.has(other)) continue;
          led ??= findLed(timed);
          if (
            !led.some((lead) => lead.body === other && lead.interval.start < middle && middle < lead.interval.end)
          )
            return false;
          touched.add(other);
        }
      }
    }
  return true;
}
