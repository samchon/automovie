import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";
import type { IAutoMovieStagingVector3 } from "../term/IAutoMovieStagingVector3";

/**
 * An acceleration that depends on the place, such as that of a far mass.
 *
 * It moves a stone and a leaf alike. Wind does not: it is the flow of a fluid
 * without a surface.
 */
export interface IAutoMovieStagingInfluenceField {
  /** The variant. */
  readonly type: "field";

  /** What it acts on. */
  readonly on: IAutoMovieBodySet;

  /** The frame that carries the field, with its centre at the origin. */
  readonly in: IAutoMovieFrameReference;

  /** Even acceleration in the axes of `in`, metres per second squared. */
  readonly even?: IAutoMovieStagingVector3;

  /**
   * Pull toward the centre that falls with the square of the distance, cubic
   * metres per second squared. Negative pushes away.
   */
  readonly central?: IAutoMovieStagingNumber;

  /** Its size over time. Absent, 1. */
  readonly size?: IAutoMovieStagingScalar;
}
