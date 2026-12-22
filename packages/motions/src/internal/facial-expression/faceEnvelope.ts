import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanPartExpression,
} from "@automovie/interface";

import { AutoMovieMotionHumanFaceExpression } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceExpression";

/**
 * A face that rises between two instants, holds and leaves between two more.
 *
 * @param target The face at its fullest.
 * @param intensity The share of it that shows, from 0 to 1.
 * @param onset The instant it starts to show.
 * @param hold The instant it is fully there.
 * @param offset The instant it starts to go.
 * @param end The instant it is gone.
 * @param priority The tier of the face; `beat` when absent.
 * @returns The expression part.
 */
export function faceEnvelope(
  target: IAutoMovieExpressionRecipe,
  intensity: number,
  onset: string,
  hold: string,
  offset: string,
  end: string,
  priority?: "base" | "beat" | "micro" | "override",
): IAutoMovieMotionHumanPartExpression<string> {
  return AutoMovieMotionHumanFaceExpression.expression({
    face: {
      type: "envelope",
      target: {
        name: target.name,
        bases: [{ type: "recipe", recipe: target, weight: intensity }],
        channels: {},
      },
      onset,
      hold,
      offset,
      end,
    },
    ...(priority === undefined ? {} : { priority }),
  });
}
