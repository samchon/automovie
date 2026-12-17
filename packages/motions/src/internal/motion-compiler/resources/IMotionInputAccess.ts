import type { IAutoMovieMotionParameter } from "@automovie/interface";

import type { IMotionGuard } from "./IMotionGuard";
import type { IMotionProjection } from "./IMotionProjection";

/** A declared input. Reading its address never demands the input itself. */
export interface IMotionInputAccess extends IMotionProjection {
  readonly type: "input";
  readonly name: string;
  readonly kind: IAutoMovieMotionParameter["type"];
  /** Omission denotes the entire domain record. */
  readonly field?:
    | "hand" | "prop" | "lift" | "dominance" | "holds" | "offset" | "defaults"
    | "origin" | "velocity" | "gravity" | "radius" | "scope"
    | "id" | "point" | "normal" | "restitution" | "friction" | "gyration";
  readonly guard?: IMotionGuard;
}
