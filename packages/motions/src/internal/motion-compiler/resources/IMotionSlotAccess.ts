import type { IMotionGuard } from "./IMotionGuard";
import type { IMotionProjection } from "./IMotionProjection";

/** A result of another command in the same lexical block and iteration. */
export interface IMotionSlotAccess extends IMotionProjection {
  readonly type: "slot";
  /** @minimum 0 */
  readonly slot: number;
  /** Guarded projections of the original request captured by a lift slot. */
  readonly field?: "handle" | "along" | "use" | "scene" | "interrupts";
  readonly guard?: IMotionGuard;
}
