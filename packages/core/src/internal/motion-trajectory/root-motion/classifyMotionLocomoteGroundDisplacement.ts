import type {
  IAutoMovieClassifyLocomoteGroundDisplacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreLocomoteGroundEpsilon } from "../../../motion/evaluation/AutoMovieCoreLocomoteGroundEpsilon";

/** Classify travel using the shared ground epsilon. */
export function classifyMotionLocomoteGroundDisplacement(
  displacement: IAutoMovieVector3,
): IAutoMovieClassifyLocomoteGroundDisplacement.IResult {
  const groundDistance: number = Math.hypot(displacement.x, displacement.z);
  const travelDistance: number = Math.hypot(
    displacement.x,
    displacement.y,
    displacement.z,
  );
  const alreadyThere: boolean =
    travelDistance < AutoMovieCoreLocomoteGroundEpsilon;
  return {
    groundDistance,
    travelDistance,
    alreadyThere,
    verticalOnly:
      alreadyThere === false &&
      groundDistance < AutoMovieCoreLocomoteGroundEpsilon,
  };
}
