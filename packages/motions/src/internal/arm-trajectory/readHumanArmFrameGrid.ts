import { HUMAN_ARM_FRAME_STEP } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_FRAME_STEP";

/**
 * A span's instants a frame apart, its two ends among them: the frame grid
 * where no trajectory gives its own.
 * Parameter start: The span's first instant, seconds.
 * Parameter end: Its last, seconds.
 * Returns: The instants, rising.
 */
export function readHumanArmFrameGrid(start: number, end: number): number[] {
  const grid: number[] = [start];
  for (let j: number = 1; start + j * HUMAN_ARM_FRAME_STEP < end - 1e-9; ++j)
    grid.push(start + j * HUMAN_ARM_FRAME_STEP);
  grid.push(end);
  return grid;
}
