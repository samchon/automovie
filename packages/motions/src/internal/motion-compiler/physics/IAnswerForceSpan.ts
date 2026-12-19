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

  /** The level speed the push gives the centre, m/s. */
  speed: number;

  /**
   * The same span for a push of another level speed along the same direction,
   * m/s.
   */
  spanAt: (
    speed: number,
  ) => AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanResult;

  /** The push's stated measure: its unit and how much of it one m/s is. */
  stated: IAnswerForceSpan.IStated;

  /** The defaults it read. */
  defaults: IAutoMovieMotionHumanDefault.IUse[];
}
export namespace IAnswerForceSpan {
  /** A push's stated measure. */
  export interface IStated {
    /** An impulse's newton seconds, or a push's metres per second. */
    unit: "N s" | "m/s";

    /** The stated measure of one m/s of level speed. */
    per: number;
  }
}
