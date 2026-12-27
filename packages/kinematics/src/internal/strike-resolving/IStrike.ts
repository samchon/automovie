import type {
  IAutoMovieDirections,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsImpact } from "@automovie/physics";

import type { IPasses } from "../leg-solving/IPasses";

/** A statement by which two links meet or part with a speed at one second. */
export interface IStrike {
  /** Number of the statement. */
  readonly statement: number;

  /** The meeting selecting the solids of a goal, absent for relation edges. */
  readonly meeting?: number;

  /** Contact measured for a target with no attached frame, in world axes. */
  readonly witness?: {
    /** Midpoint of the two surface witnesses, metres. */
    readonly point: IAutoMovieVector3;
    /** Unit normal from the striking surface to the struck surface. */
    readonly normal: IAutoMovieVector3;
  };

  /** The second. */
  readonly second: number;

  /**
   * `goal` for an end that arrives, `begin` and `end` for the edges of a relation, `touch` for two
   * bodies that met without a statement of when.
   */
  readonly kind: "goal" | "begin" | "end" | "touch";

  /** The frame that strikes. Its place is the point of the touch. */
  readonly a: IAutoMovieResolvedFrameFixed;

  /** What is struck. */
  readonly b: IStrike.IStruck;

  /** The frame in which a goal wants `a`, else `null`. */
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
