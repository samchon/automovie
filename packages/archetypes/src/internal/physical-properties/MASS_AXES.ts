import type { MassAxis } from "./MassAxis";

/**
 * Tensor and parallel-axis terms visit axes in the same fixed order.
 */
export const MASS_AXES: readonly MassAxis[] = ["x", "y", "z"];
