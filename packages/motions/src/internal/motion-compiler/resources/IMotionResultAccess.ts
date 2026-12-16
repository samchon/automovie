import type { IMotionProjection } from "./IMotionProjection";

/** A result at the current command's slot. Publications retain their occurrence. */
export interface IMotionResultAccess extends IMotionProjection {
  readonly type: "result";
  readonly kind: "value" | "event" | "outcome";
}
