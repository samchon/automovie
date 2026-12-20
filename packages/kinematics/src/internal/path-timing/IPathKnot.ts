import type { IPathLimit } from "./IPathLimit";

/** Limits at one path coordinate. Only the grid constraints are certified. */
export interface IPathKnot {
  readonly position: number;
  /** Nonnegative path speed bounds in coordinate units per second. */
  readonly minimum: number;
  readonly maximum: number;
  /** Limits apply on both sides of this knot. */
  readonly limits: readonly IPathLimit[];
}
