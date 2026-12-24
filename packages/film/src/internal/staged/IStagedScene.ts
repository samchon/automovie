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

import type { ICameraLinks } from "./ICameraLinks";
import type { IStagedFeature } from "./IStagedFeature";

/** The compiled staging of a scene with everything that a shot looks up in it once. */
export interface IStagedScene {
  readonly motion: IAutoMovieStagedMotion;
  readonly report: IAutoMovieStagingReport;
  readonly tolerance: IAutoMovieTolerance;
  readonly names: AutoMovieKinematicsMotionNaming.INames;

  /**
   * Every feature that the shot names. The key is the declared object: the frame
   * of a region, the target of a camera or of a focus, or the selector of a fact.
   */
  readonly features: ReadonlyMap<object, IStagedFeature>;

  /** The placement of the environment that a body stands for, by the id of the body. */
  readonly placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>;

  /** Null when the shot asks for no distance, and when the solids of a body cannot be prepared. */
  readonly links: ICameraLinks | null;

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
