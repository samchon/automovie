import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IMassState } from "./IMassState";

/** Reads some bodies and their common mass at a second, as seen from one side. */
export type IMassReader<Value = IMassReader.IWhole> = (
  second: number,
  side: AutoMovieCompilerSide,
) => IAutoMovieStagingResult<Value>;
export namespace IMassReader {
  /** The common mass and how it moves. */
  export interface IMoved {
    readonly pose: IAutoMovieResolvedPose;
    readonly mass: IMassState;
  }

  /** The inertia of each body. */
  export interface ITurned {
    readonly pose: IAutoMovieResolvedPose;

    /** What the sweep of each body gave, in the order of the pose. */
    readonly masses: readonly AutoMovieKinematicsTreeSweep.IInertia[];
  }

  /** Both together. */
  export interface IWhole extends IMoved, ITurned {}
}
