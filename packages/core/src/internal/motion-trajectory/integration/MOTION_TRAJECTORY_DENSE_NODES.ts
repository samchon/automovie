import { MOTION_TRAJECTORY_DEFECT_NODES } from "../polynomial/MOTION_TRAJECTORY_DEFECT_NODES";

/**
 * The method's stage fractions, its endpoints and the two derivative nodes,
 * ascending.
 */
export const MOTION_TRAJECTORY_DENSE_NODES: readonly number[] = [
  0,
  1 / 5,
  3 / 10,
  4 / 5,
  8 / 9,
  1,
  ...MOTION_TRAJECTORY_DEFECT_NODES,
].sort((a: number, b: number): number => a - b);
