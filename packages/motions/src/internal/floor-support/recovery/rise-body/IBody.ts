import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A rise's body.
 */
export interface IBody {
  /**
   * The risen posture at a second since the rise's start.
   */
  posture: (t: number) => IAutoMovieMotionHumanPosture;

  /**
   * The hands entered off their rests, which settle onto them while the
   * feet are drawn (`prepared`).
   */
  settles: Partial<Record<AutoMovieHumanSide, true>>;
}
