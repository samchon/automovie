import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import type { IMovement } from "../leg-solving/IMovement";

/** Which movements follow from rolling, as the declaration and the seconds tell it alone. */
export interface IRollingPlan {
  /** What is laid, one after the other. An entry reads the rolling of those before it. */
  readonly layers: readonly IRollingPlan.ILayer[];

  /** Coordinates whose movement the layers write, so that nothing solves them. */
  readonly written: readonly IRollingPlan.IWritten[];

  /** Times in which a driven round side leads a root, so that no mass does. */
  readonly led: readonly IMovement.ILed[];

  /** Request-scoped O(1) lookup tables built once with the plan, keyed by body -> coordinate -> intervals. */
  readonly index?: IRollingPlan.IIndex;
}
export namespace IRollingPlan {
  /** What is laid for one body at once. */
  export type ILayer = Pick<AutoMovieKinematicsSurfaceRolling.ILed, "body" | "leads" | "taken">;

  /** A coordinate over the time in which rolling moves it. */
  export interface IWritten {
    /** Number of the body. */
    readonly body: number;

    /** Number of the coordinate. */
    readonly coordinate: number;

    /** Its seconds. Behind the last touch it runs on until a statement takes it over. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** Prepared per-plan lookup tables for rolling intervals by body and coordinate. */
  export interface IIndex {
    readonly leads: ReadonlyMap<number, ReadonlyMap<number, readonly IAutoMovieMotionInterval[]>>;
    readonly written: ReadonlyMap<number, ReadonlyMap<number, readonly IAutoMovieMotionInterval[]>>;
  }
}
