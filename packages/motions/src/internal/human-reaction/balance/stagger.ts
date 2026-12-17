import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartAnswerForce,
  IAutoMovieMotionHumanStagger,
} from "@automovie/interface";

import { AutoMovieMotionHumanForce } from "../../../primitives/human/authoring/balance/AutoMovieMotionHumanForce";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { STAGGER } from "./stagger/STAGGER";
import type { StaggerPhase } from "./stagger/StaggerPhase";

/** Catch a push with recovery steps, at the times the steps themselves take. */
export function stagger(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
): ReturnType<typeof STAGGER> {
  const { target, speed, manner }: IAutoMovieMotionHumanStagger.IParams =
    context.params;
  const operation: IAutoMovieMotionHumanPartAnswerForce<
    StaggerPhase | "start" | "end"
  > = AutoMovieMotionHumanForce.respond<StaggerPhase | "start" | "end">({
    start: "start",
    end: "end",
    outcome: "step",
    push: {
      speed,
      from:
        target === undefined
          ? undefined
          : AutoMovieMotionHumanFrame.of({ target }),
    },
  });
  return STAGGER(context, {
    timing: {
      manner,
      phases: [
        {
          name: "pushed",
          length: { type: "operation", operation, end: "tipped" },
          fixed: true,
          event: false,
        },
        {
          name: "tipped",
          length: {
            type: "operation",
            operation,
            start: "tipped",
            end: "caught",
          },
          fixed: true,
        },
        { name: "caught", length: 0 },
        { name: "stroke", length: 0 },
        {
          name: "relax",
          length: { type: "operation", operation, start: "caught" },
        },
      ],
    },
    operands: [operation],
  });
}
