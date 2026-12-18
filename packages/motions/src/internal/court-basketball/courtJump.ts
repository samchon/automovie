import type {
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { CourtJumpInstant } from "./CourtJumpInstant";
import type { ICourtJump } from "./ICourtJump";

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
