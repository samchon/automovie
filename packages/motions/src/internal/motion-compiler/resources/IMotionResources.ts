import type { IMotionAccess } from "./IMotionAccess";
import type { MotionEffect } from "./MotionEffect";

/**
 * Direct projections in evaluation order. Duplicates are meaningful.
 * Nested blocks retain their own effects and bindings under their guards.
 * A potential outcome does not by itself demand a dead operation.
 */
export interface IMotionResources {
  readonly reads: readonly IMotionAccess[];
  readonly writes: readonly IMotionAccess[];
  readonly effects: readonly MotionEffect[];
  readonly order: "data" | "publication" | "control" | "barrier";
}
