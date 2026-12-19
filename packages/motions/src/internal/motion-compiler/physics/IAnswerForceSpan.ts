import { type AutoMovieCorePhysicalBalanceTypes } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanDefault,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A prepared answer and what it starts from. */
export interface IAnswerForceSpan {
  /** The recovery span, on action seconds. */
  span: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanResult;

  /** The centre of mass at the push, world metres. */
  center: IAutoMovieVector3;

  /** Each ankle at the push, world metres. */
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /** The push's action second. */
  push: number;

  /** The pendulum's rate the span runs at, per second (IHMC's omega0). */
  omega: number;

  /** The defaults it read. */
  defaults: IAutoMovieMotionHumanDefault.IUse[];
}
