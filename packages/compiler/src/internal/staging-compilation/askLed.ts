import type { IMassAsked } from "./IMassAsked";
import type { ITimed } from "./ITimed";
import { ledInStep } from "./ledInStep";

/** List the bodies whose root their mass carries, with the seconds that one step finishes. */
export function askLed(timed: ITimed, step: number): readonly IMassAsked[] {
  return ledInStep(timed, step)
    .map(({ body, interval: { start }, until }) => ({ body, interval: { start, end: until }, isLed: true }))
    .filter(({ interval: { start, end } }) => start < end);
}
