import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";

/**
 * The seconds of the leg chain's frame grid (`HUMAN_ARM_TRAJECTORY_STEP`) over
 * a plan, the last clamped to its end.
 *
 * @param end The plan's duration, seconds.
 * @returns The frame seconds, from 0.
 */
export function humanLegSeedTimes(end: number): number[] {
  const step: number = HUMAN_ARM_TRAJECTORY_STEP;
  return Array.from(
    { length: Math.floor(end / step + 1e-9) + 1 },
    (_: unknown, k: number): number => Math.min(end, k * step),
  );
}
