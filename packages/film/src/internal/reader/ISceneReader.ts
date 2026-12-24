import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieFilmView,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import type { ICameraSample } from "../camera/ICameraSample";

/** What moves in a scene. */
export interface ISceneReader {
  /** The state at a film second. Null when the movement does not reach it. */
  read(
    second: number,
    side?: AutoMovieCompilerSide,
  ): ISceneReader.ISample | null;

  /** What a camera reads at a film second. Null when the movement does not reach it. */
  camera(second: number, side?: AutoMovieCompilerSide): ICameraSample | null;
}

export namespace ISceneReader {
  /** The state of everything that moves at one instant. */
  export interface ISample {
    readonly second: number;

    /** What a camera reads of it. */
    readonly camera: ICameraSample;

    /** Every placement of the environment that something of the scene moves. */
    readonly moved: readonly {
      readonly placement: IAutoMovieStagingBody.IPlacement;
      readonly root: IAutoMovieRigidTransform;
    }[];

    /** What a view shows of it. */
    view(): Pick<IAutoMovieFilmView, "staged">;

    /** Move the camera's ball along a line until something of the scene or an obstacle stops it. */
    sweep(way: {
      readonly from: IAutoMovieVector3;
      readonly to: IAutoMovieVector3;
      readonly radius: number;
      /** What stands still beside the scene. */
      readonly obstacles: readonly IAutoMovieEnvironmentCollisionShape[];
      /** Ids of the bodies that do not count. */
      readonly excluded: ReadonlySet<string>;
    }): IFilmResult<IAutoMovieCompilerFilm.ISweep>;
  }
}
