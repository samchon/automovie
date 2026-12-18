import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

/** One court jump. */
export interface ICourtJump {
  /** The course the push launches the body into. */
  launch: IAutoMovieMotionHumanFlightCourse;

  /** The pushing feet, which also land. */
  feet: "both" | AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;

  /** Knee flexion at the deepest, degrees. */
  depth: number;

  /** Whether the action lasts through the landing. */
  landed: boolean;
}
