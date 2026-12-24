import type {
  IAutoMovieDirections,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
} from "@automovie/interface";
import type { AutoMoviePhysicsImpact } from "@automovie/physics";

import type { IPasses } from "./IPasses";

/** A statement by which two links meet or part with a speed at one second. */
export interface IStrike {
  /** Number of the statement. */
  readonly statement: number;

  /** The second. */
  readonly second: number;

  /** `goal` for an end that arrives, `begin` and `end` for the edges of a relation. */
  readonly kind: "goal" | "begin" | "end";

  /** The frame that strikes. Its place is the point of the touch. */
  readonly a: IAutoMovieResolvedFrameFixed;

  /** What is struck. */
  readonly b: IStrike.IStruck;

  /** The frame in which a goal wants `a`, or `null` for a relation. */
  readonly target: IAutoMovieResolvedFrame | null;

  /** Whether the statement turns `a`, so that its outward axis is the normal of the touch. */
  readonly isTurned: boolean;

  /** What the touch does. */
  readonly response: AutoMoviePhysicsImpact.IResponse;

  /** Whether the touch changes the motion of `a` and that of `b`. */
  readonly answers: readonly [boolean, boolean];

  /** The directions in the axes of `a` that are held from then on. */
  readonly holds: readonly (keyof IAutoMovieDirections)[];

  /** Speed along the normal with which both part at the end of a relation, metres per second, else 0. */
  readonly parts: number;

  /** Coordinates that stand firm. */
  readonly stiff: readonly IAutoMovieResolvedCoordinateUse[];

  /** What was assumed for the answer of the pair. */
  readonly findings: readonly IPasses.IFinding[];
}
export namespace IStrike {
  /** The struck side. */
  export interface IStruck {
    /** Number of the body, -1 for the world. */
    readonly body: number;

    /** Number of the link, -1 for the world. */
    readonly link: number;

    /** The frame on it that is met, or `null` when the statement names none. */
    readonly frame: IAutoMovieResolvedFrameFixed | null;
  }
}
