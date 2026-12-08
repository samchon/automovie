import { HUMAN_LEG_SAMPLING_ORDER } from "./HUMAN_LEG_SAMPLING_ORDER";

/** Uniform phases of the radial tables, radians, one per control point. */
export const HUMAN_LEG_SAMPLING_PHASES: number[] = Array.from(
  { length: HUMAN_LEG_SAMPLING_ORDER },
  (_: unknown, j: number): number => (2 * Math.PI * j) / HUMAN_LEG_SAMPLING_ORDER,
);
