import { AutoMovieHumanFootPlaces } from "../../../generation/AutoMovieHumanFootPlaces";

export function names(side: "left" | "right"): readonly string[] {
  return Array.from(
    AutoMovieHumanFootPlaces.TOES.keys(),
    (index: number): string => `toe.${side}.${index + 1}`,
  );
}
