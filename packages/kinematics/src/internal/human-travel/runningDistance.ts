import type { ITravelClock } from "./ITravelClock";

/** Horizontal running distance in metres, including the two rest transitions. */
export function runningDistance(
  clock: ITravelClock,
  duty: number,
  index: number,
  time: number,
): number {
  const { period, advance, seconds, footfalls } = clock;
  const last: number = footfalls.length - 1;
  const stance: number = 2 * duty * period;
  const local: number = time - index * period;
  if (index === last || (!index && local <= stance)) {
    const u: number = Math.min(1, (!index ? local : seconds - time) / stance);
    const offset: number = duty * advance * (u * u * u) * (2 - u);
    return !index ? offset : last * advance - offset;
  }
  return (index - duty) * advance + (advance / period) * local;
}
