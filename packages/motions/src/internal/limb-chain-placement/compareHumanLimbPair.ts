import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanLimbOrderKey as key } from "./humanLimbOrderKey";

/**
 * Compare the original complete paired-arm key and then its complete image:
 * root, name-sorted clinical joint tuples, left goal, right goal. Complete
 * lowering and whole-array JSON observation preserve getter/toJSON keys, suffix
 * effects and representative choice for arbitrary public input.
 */
export function compareHumanLimbPair(
  original: IAutoMoviePose,
  goals: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
  image: IAutoMoviePose,
  reflected: Readonly<Record<AutoMovieHumanSide, IAutoMovieHumanLimbGoal>>,
): number {
  const a: string = key(original, goals);
  const b: string = key(image, reflected);
  return a <= b ? (a === b ? 0 : -1) : 1;
}
