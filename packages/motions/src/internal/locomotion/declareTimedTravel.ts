import type {
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

/** Put a travel on a clock that lasts as long as its route. */
export function declareTimedTravel(
  operation: IAutoMovieMotionHumanPartTravel<"start" | "end">,
): IAutoMovieMotionHumanTimedOperation<
  "travel",
  IAutoMovieMotionHumanPartTravel<"start" | "end">
> {
  return {
    clock: {
      phases: [
        {
          name: "travel",
          length: { type: "operation", operation },
          fixed: true,
          event: false,
        },
      ],
    },
    operation,
  };
}
