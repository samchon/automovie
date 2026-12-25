import type { ITimed } from "../leg-solving/ITimed";
import type { IMassAsked } from "./IMassAsked";
import { ledInStep } from "./ledInStep";

/**
 * List the bodies whose root their mass carries, with the seconds that one step finishes.
 *
 * The mass is found to the end of its time, because what comes later decides how it sets off. What a
 * later step has not worked on yet is read from the way that the bodies have before it.
 */
export function askLed(timed: ITimed, step: number): readonly IMassAsked[] {
  return ledInStep(timed, step)
    .filter(({ interval: { start }, until }) => start < until)
    .map(({ body, interval, until }) => ({ body, interval, until, isLed: true }));
}
