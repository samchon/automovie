import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** The held basketball grip carried from entry through release. */
export interface IBasketballHeldGrip {
  /** Subject id of the held spherical basketball. */
  readonly prop: string;

  /** Hand whose grip carries the ball's orientation. */
  readonly side: AutoMovieHumanSide;

  /** Maps a desired root-frame palm attitude to the held ball's grip attitude. */
  readonly rotation: (palm: IAutoMovieQuaternion) => IAutoMovieQuaternion;
}
