import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerStaging,
  IAutoMovieEnvironment,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagingReport,
  IAutoMovieTolerance,
} from "@automovie/interface";
import type { AutoMovieKinematicsMotionNaming } from "@automovie/kinematics";

import type { ICameraSample } from "../camera/ICameraSample";
import type { ICameraLinks } from "./ICameraLinks";

/** The compiled staging of a scene with everything that a shot looks up in it once. */
export interface IStagedScene {
  readonly motion: IAutoMovieStagedMotion;
  readonly report: IAutoMovieStagingReport;
  readonly tolerance: IAutoMovieTolerance;
  readonly names: AutoMovieKinematicsMotionNaming.INames;

  /** The placement of the environment that a body stands for, by the id of the body. */
  readonly placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>;

  /** Null when the shot asks for no distance, and when the solids of a body cannot be prepared. */
  readonly links: ICameraLinks | null;

  /**
   * The places that the shot names, at a second. Only what carries them is computed.
   *
   * @param side From which side a change at this second is read. Absent, from the right.
   */
  follow(second: number, side?: AutoMovieCompilerSide): ICameraSample;

  /**
   * The state of every body at a second.
   *
   * @param side From which side a change at this second is read. Absent, from the right.
   * @param rates Whether velocities are read too. Absent, not.
   */
  read(
    second: number,
    side?: AutoMovieCompilerSide,
    rates?: boolean,
  ): IAutoMovieStagedSample;

  /** What each relation of the motion bears at a second, asked of the compiler. */
  loads(
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<IAutoMovieCompilerStaging["loads"]>;
}
