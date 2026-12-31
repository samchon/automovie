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

import type { IFilmResult } from "../binding/IFilmResult";
import type { ICameraSample } from "../camera/ICameraSample";
import type { ICameraLinks } from "./ICameraLinks";
import type { IStages } from "./IStages";
import type { carrySite } from "./carrySite";

/** The compiled staging of a scene with everything that a shot looks up in it once. */
export interface IStagedScene {
  readonly motion: IAutoMovieStagedMotion;
  readonly report: IAutoMovieStagingReport;
  readonly tolerance: IAutoMovieTolerance;
  readonly names: AutoMovieKinematicsMotionNaming.INames;
  readonly playerFor: IStages.IMotion["playerFor"];
  /** Fixed site frames, shared by the samples of this play alone. */
  carriedSite?(body: number, site: Parameters<typeof carrySite>[2]): ReturnType<typeof carrySite>;

  /** The placement of the environment that a body stands for, by the id of the body. */
  readonly placed: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>;

  /**
   * Timed replacements (`replaces.from !== undefined`) keyed by placement id,
   * holding the single resolved takeover instant on the staging clock (#9052).
   */
  readonly timedReplaces?: ReadonlyMap<
    string,
    {
      readonly placement: IAutoMovieEnvironment.IPlacement;
      readonly bodyId: string;
      readonly bodyIndex: number;
      readonly from: number;
    }
  >;

  /**
   * What the camera and a line of sight can meet, with what is wrong with it. It is
   * prepared once per retained layout. Omit the second for the base layout.
   * Null when the shot asks for no distance.
   */
  links(second?: number, side?: AutoMovieCompilerSide): IFilmResult<ICameraLinks, ICameraLinks | null>;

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
   * @param bodies Numbers of the bodies that are read, with their holders; the
   *   others are `absent`. Absent, every body is read.
   */
  read(
    second: number,
    side?: AutoMovieCompilerSide,
    rates?: boolean,
    bodies?: ReadonlySet<number>,
  ): IAutoMovieStagedSample;

  /** What each relation of the motion bears at a second. The compiler prepares it when first asked. */
  loads(
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<IAutoMovieCompilerStaging["loads"]>;
}
