import type { IAutoMovieVector3 } from "@automovie/interface";

/** A tapered cord whose loop runs out to a cracking tip. */
export namespace IAutoMovieEngineMotionChainCrack {
  /** A cord, straight behind its loop at release. */
  export interface IProps {
    /** The cord's length, metres, positive. */
    length: number;

    /** Mass per metre at the handle, kilograms per metre, positive. */
    density: number;

    /** Mass per metre at the tip over the handle's, above 0 and at most 1. */
    taper: number;

    /** How many points the cord is read at, at least 2. */
    points: number;

    /** The film second the loop leaves the handle. */
    start: number;

    /** The handle's point at release, world metres. */
    handle: IAutoMovieVector3;

    /** The direction the loop runs, any nonzero length. */
    direction: IAutoMovieVector3;

    /** The direction the loop opens toward, across `direction`. */
    side: IAutoMovieVector3;

    /** The loop's speed at release, metres per second, positive. */
    speed: number;

    /** The loop's radius at release, metres, positive. */
    radius: number;
  }

  /** A prepared crack. */
  export interface IPrepared {
    /** The film second the loop reaches the tip. */
    crack: number;

    /** The tip's greatest speed, metres per second. */
    tip: number;

    /** Whether the tip passes the speed of sound. */
    supersonic: boolean;

    /** The cord's points at a film second, handle to tip, world metres. */
    at: (seconds: number) => IAutoMovieVector3[];
  }

  /** Why a crack is refused. */
  export type RefusalKind = "length" | "taper" | "radius" | "direction";
}
