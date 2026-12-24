import type {
  IAutoMovieExpressionRecipe,
  IAutoMovieMotionHumanPartExpression,
} from "@automovie/interface";

import type { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { AutoMovieMotionHumanFaceAct as FaceAct } from "../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";

/**
 * The face of a dancer, there from the first beat until the music is over.
 *
 * A dance that ends with its music lets the face go after the last beat, since a face that
 * stood to the end would step off.
 */
export function danceFace(
  target: IAutoMovieExpressionRecipe, { windows, last }: Pick<Groove.ITimed, "windows" | "last">,
): IAutoMovieMotionHumanPartExpression<string> {
  return FaceAct.express<string>({
    target,
    intensity: 1,
    onset: "start",
    hold: "beat.1",
    offset: last === "end" ? windows[windows.length - 1]!.time : last,
    end: "end",
  });
}
