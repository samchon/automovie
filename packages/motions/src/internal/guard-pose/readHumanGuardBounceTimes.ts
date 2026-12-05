import { HUMAN_STANCE_RATE } from "./HUMAN_STANCE_RATE";

/** Collect the interior quarter-cycle instants of the held stance. */
export function readHumanGuardBounceTimes(start: number, end: number, bounce: boolean): number[] {
  const quarter: number = 1 / (4 * HUMAN_STANCE_RATE);
  const times: number[] = [];
  if (!bounce) return times;
  for (let t: number = start + quarter; t < end; t += quarter) times.push(t);
  return times;
}
