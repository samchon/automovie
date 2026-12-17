import type {
  IAutoMovieModel,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What one joint of a door or window moves, as a model of its own.
 *
 * Its frame keeps the axes of the whole model. Its origin is the least corner of
 * its parts in `X` and `Y`, in the plane of the joint, so the panel that the
 * building records covers it from there.
 */
export interface IBuildingLeaf {
  /** Id of the joint. */
  readonly joint: string;

  /** The joint that carries this one, or `null` for the fixed frame. */
  readonly parent: string | null;

  /** Its parts, with what they carry to hold or touch. */
  readonly model: IAutoMovieModel;

  /** Its origin at rest in the whole model. */
  readonly origin: IAutoMovieVector3;

  /** Its size along `X`, metres. */
  readonly width: number;

  /** Its size along `Y`, metres. */
  readonly height: number;

  /** Its travel in its own frame. */
  readonly motion: IAutoMovieTravelMotion;
}
