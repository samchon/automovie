import type { IAutoMovieMotionSpatialPath } from "../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMovieEnvironment } from "./IAutoMovieEnvironment";

/**
 * A declared environment, as the environment compiler computes it.
 *
 * Doors and lifts publish their joints, travel and stops in the operations of
 * their building's record, and whatever runs on a path publishes it here. The
 * anchors are the places where a motion starts, stops or takes hold.
 */
export interface IAutoMovieCompiledEnvironment extends IAutoMovieEnvironment {
  /** The tracks by the entry that declares them. */
  tracks: Readonly<Record<string, IAutoMovieCompiledEnvironment.ITrack>>;
}

/** What a compiled environment publishes beside its records. */
export namespace IAutoMovieCompiledEnvironment {
  /** A path that cars run on. */
  export interface ITrack {
    /** The path in world metres. */
    path: IAutoMovieMotionSpatialPath;

    /** Metres along the path at which each car rests, by the car's id. */
    rest: Readonly<Record<string, number>>;

    /** Metres along the path at which each station's car stops, by station. */
    stops: Readonly<Record<string, number>>;
  }
}
