import type { StagePoleBladePropSection } from "./StagePoleBladePropSection";

/**
 * Side ornament sharing a narrow overlap with the axial blade: heights as
 * shares of its own length above the shaft, left and right as shares of its
 * reach from the axis.
 */
export const STAGE_POLE_BLADE_PROP_SIDE_BLADE: readonly [
  StagePoleBladePropSection,
  StagePoleBladePropSection,
  StagePoleBladePropSection,
] = [
  [0, 0.1, 0.88],
  [0.42, 0.05, 1],
  [1, 0.1, 0.74],
];
