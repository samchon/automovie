import type {
  IAutoMovieFootPlant,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePlantedFeet,
} from "@automovie/interface";

/** Assemble corrected keyframes and stance metadata around the source clip. */
export function plantingAssemblePlantedFeet(
  motion: IAutoMovieMotion,
  keyframes: IAutoMovieKeyframe[],
  plants: IAutoMovieFootPlant[],
): IAutoMoviePlantedFeet {
  return {
    motion: {
      ...motion,
      keyframes,
    },
    plants,
  };
}
