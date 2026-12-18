import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";

/** The instants every court jump names. */
export type CourtJumpInstant = "start" | "flight" | "touchdown" | "end";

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

/** Push off, fly and, when the action lasts that long, absorb the landing. */
export function courtJump(jump: ICourtJump): {
  operations: readonly IAutoMovieMotionHumanOperand<CourtJumpInstant>[];
  airtime: (share: number) => IAutoMovieMotionHumanPhases.Length;
} {
  const { launch, feet, depth, landed }: ICourtJump = jump;
  const arc: IAutoMovieMotionHumanPartFlight<CourtJumpInstant> =
    AutoMovieMotionHumanFlight.arc({
      start: "flight",
      end: "touchdown",
      launch,
      landing: "feet",
    });
  return {
    operations: [
      AutoMovieMotionHumanFlight.takeoff({
        start: "start",
        time: "flight",
        feet,
        launch,
        depth,
        arms: false,
      }),
      arc,
      ...(landed
        ? [
            AutoMovieMotionHumanFlight.land<CourtJumpInstant>({
              time: "touchdown",
              end: "end",
              feet,
            }),
          ]
        : []),
    ],
    airtime: (share) => ({
      type: "part",
      of: { type: "operation", operation: arc },
      share,
    }),
  };
}
