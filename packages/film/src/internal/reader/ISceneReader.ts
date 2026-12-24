import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieFilmView,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBody,
  IAutoMovieVector3,
} from "@automovie/interface";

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

    /** Move the camera's ball along a line until something stops it. Null when the scene was prepared for no camera. */
    sweep(way: {
      readonly from: IAutoMovieVector3;
      readonly to: IAutoMovieVector3;
      /** Ids of the bodies that do not count. */
      readonly excluded: ReadonlySet<string>;
    }): IAutoMovieCompilerFilm.ISweep | null;
  }
}
