import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMassAsked } from "./IMassAsked";
import { ledInStep } from "./ledInStep";

/**
 * List the bodies whose root their mass carries, with the seconds that one step finishes.
 *
 * The mass is found to the end of its time, because what comes later decides how it sets off. What a
 * later step has not worked on yet is read from the way that the bodies have before it.
 *
 * @param times The times that count. Absent, those in which the mass leads the root.
 */
export function askLed(
  timed: ITimed,
  step: number,
  times?: readonly IMovement.ILed[],
): readonly IMassAsked[] {
  return ledInStep(timed, step, times)
    .filter(({ interval: { start }, until }) => start < until)
    .map(({ body, interval, until }) => ({ body, interval, until, isLed: true }));
}
