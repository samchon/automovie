import type { IAutoMovieHumanShoulderRing } from "@automovie/interface";
import { AutoMovieHumanShoulderGirdle } from "../../../generation/AutoMovieHumanShoulderGirdle";
import { AutoMovieHumanTrunkRing } from "../../../generation/AutoMovieHumanTrunkRing";

export function wall(
  input: IAutoMovieHumanShoulderRing.IInput,
  y: number,
): number[] {
  return AutoMovieHumanTrunkRing.controls(
    AutoMovieHumanShoulderGirdle.section(input, y),
  );
}
