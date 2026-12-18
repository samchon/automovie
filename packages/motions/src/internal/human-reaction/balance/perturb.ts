import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartAnswerForce,
  IAutoMovieMotionHumanPerturb,
} from "@automovie/interface";

import { PERTURB } from "./perturb/PERTURB";

/** Sway, step, fall, resist or be drawn, as the forces on the body decide. */
export function perturb(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPerturb.IParams>,
): ReturnType<typeof PERTURB> {
  const {
    outcome = "auto",
    partner,
    fulcrum,
    on,
    manner,
  }: IAutoMovieMotionHumanPerturb.IParams = context.params;
  const operation: IAutoMovieMotionHumanPartAnswerForce<
    "answer" | "start" | "end"
  > = {
    type: "answerForce",
    props: {
      start: "start",
      end: "end",
      outcome:
        outcome === "auto"
          ? undefined
          : outcome === "yield" || outcome === "thrown"
            ? "drawn"
            : outcome,
      over:
        outcome === "thrown" && partner !== undefined && fulcrum !== undefined
          ? { by: partner, fulcrum, on }
          : undefined,
    },
  };
  return PERTURB(context, {
    timing: {
      manner,
      phases: [
        {
          name: "answer",
          length: { type: "operation", operation },
          event: false,
        },
      ],
    },
    operands: [operation],
  });
}
