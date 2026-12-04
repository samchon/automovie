import type { IAutoMovieHumanHeadNoseFrame, IAutoMovieHumanHeadPrior } from "@automovie/interface";
import { AutoMovieHumanHeadMath } from "../../../generation/AutoMovieHumanHeadMath";

export function ball(
  frame: IAutoMovieHumanHeadNoseFrame.IFrame,
  ball: IAutoMovieHumanHeadPrior.IFace["tipBall"],
  a: number,
): number {
  return (
    frame.lead *
    AutoMovieHumanHeadMath.bell4(
      Math.hypot(
        frame.v / (frame.v < 0 ? ball[0]! : ball[1]!),
        a / (ball[2]! * frame.width),
      ),
    )
  );
}
