import type { Axis } from "./Axis";

/**
 * Tensor and parallel-axis terms visit axes in the same fixed order.
 */
export const AXES: readonly Axis[] = ["x", "y", "z"];
