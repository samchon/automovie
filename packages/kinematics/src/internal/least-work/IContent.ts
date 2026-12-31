import type {
  AutoMovieStagingUnit,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The exact fields of a problem in the selected frame and clock.
 */
export interface IContent {
  /** Add words, counts and choices as they are. */
  readonly text: (
    ...words: readonly (string | number | boolean | null)[]
  ) => void;

  /** Add lengths, metres. */
  readonly lengths: (...values: readonly number[]) => void;

  /** Add shares, unit directions and declared numbers. */
  readonly ratios: (...values: readonly number[]) => void;

  /** Add numbers of a unit. */
  readonly values: (
    unit: AutoMovieStagingUnit,
    ...values: readonly number[]
  ) => void;

  /** Add a second as a share of the time of the span. */
  readonly second: (second: number) => void;

  /** Add a place, metres. */
  readonly place: (place: IAutoMovieVector3) => void;

  /** Add the four components of the chosen quaternion. */
  readonly attitude: (rotation: IAutoMovieQuaternion) => void;

  /** Add parts whose order means nothing, each written by itself. */
  readonly sorted: (parts: readonly ((content: IContent) => void)[]) => void;

  /** Add the least of several texts that say the same. */
  readonly least: (ways: readonly ((content: IContent) => void)[]) => void;

  /** State that something counts in seconds, so that a longer span is another problem. */
  readonly lasts: () => void;

  /** The text. */
  readonly read: () => string;
}
