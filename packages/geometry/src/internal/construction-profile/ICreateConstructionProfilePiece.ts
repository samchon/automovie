import type {
  IAutoMovieConstructionProfileLoop,
  IAutoMovieConstructionProfilePiece,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionProfileSource,
} from "../../geometry/construction/IAutoMovieConstructionProfileSource";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/** One original interval and the surface chart built on it. */
export interface ICreateConstructionProfilePiece {
  /** Stable atlas ordinal. */
  index: number;
  /** Previous piece of the same loop. */
  previous: number;
  /** Next piece of the same loop. */
  next: number;
  /** Copied original interval declaration. */
  piece: IAutoMovieConstructionProfilePiece;
  /** Copied physical loop interval and its orientation. */
  loop: IAutoMovieConstructionProfileLoop;
  /** Borrowed immutable original curve. */
  curve: IAutoMovieConstructionProfileSource.ICurve;
  /** Chart surface: station in mm by normalized piece coordinate. */
  surface: IAutoMovieSolidSurface;
}
