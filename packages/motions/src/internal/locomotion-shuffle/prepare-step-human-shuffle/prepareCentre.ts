import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import type { IHumanShuffleFeet } from "../IHumanShuffleFeet";

/**
 * The centre a step turns about.
 */
export function prepareCentre(
  body: IAutoMovieMotionHumanBody,
  pivot: AutoMovieHumanSide | undefined,
): (feet: IHumanShuffleFeet) => IAutoMovieVector3 {
  if (pivot === undefined)
    return ({ left, right }: IHumanShuffleFeet): IAutoMovieVector3 =>
      AutoMovieEngineVector3.prepareLerp(left.ankle, right.ankle)(0.5);
  const ball: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
  ) => IAutoMovieVector3 = prepareHumanFootPoint(body, pivot, "ball")();
  return (feet: IHumanShuffleFeet): IAutoMovieVector3 => ball(feet[pivot]);
}
