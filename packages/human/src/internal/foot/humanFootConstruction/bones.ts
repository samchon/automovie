import type { IAutoMovieHumanFootBones, IAutoMovieHumanFootConstruction } from "@automovie/interface";
import { AutoMovieHumanFootBones } from "../../../generation/AutoMovieHumanFootBones";

export function bones(
  inputs: IAutoMovieHumanFootConstruction.IInputs,
): Record<"left" | "right", IAutoMovieHumanFootBones.IBones> {
  return {
    left: AutoMovieHumanFootBones.of(inputs.left, 1).bones,
    right: AutoMovieHumanFootBones.of(inputs.right, -1).bones,
  };
}
