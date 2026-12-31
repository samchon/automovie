import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerFilm,
  IAutoMovieFilmView,
  IAutoMovieModelPlace,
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
  /** A placement of the environment that a body of the scene stands for. */
  export interface IMoved {
    readonly placement: IAutoMovieStagingBody.IPlacement;

    /** The model's frame in the world. */
    readonly root: IAutoMovieRigidTransform;

    /**
     * The frame of an affordance of its model in the world, on whatever link carries
     * it. Null when the rig of the body does not know it.
     */
    carried(
      site: Pick<IAutoMovieModelPlace, "id" | "surface">,
    ): IAutoMovieRigidTransform | null;
  }

  /** The state of everything that moves at one instant. */
  export interface ISample {
    readonly second: number;

    /** What a camera reads of it. */
    readonly camera: ICameraSample;

    /** Every placement of the environment that something of the scene moves. */
    readonly moved: readonly IMoved[];

    /** What a view shows of it. */
    view(): Pick<IAutoMovieFilmView, "staged">;

    /** Move the camera's ball along a line until something stops it. Null when the scene was prepared for no camera. */
    sweep(way: {
      readonly from: IAutoMovieVector3;
      readonly to: IAutoMovieVector3;
      /** Indices of excluded bodies in this motion. */
      readonly excluded: ReadonlySet<number>;
    }): IAutoMovieCompilerFilm.ISweep | null;
  }
}
