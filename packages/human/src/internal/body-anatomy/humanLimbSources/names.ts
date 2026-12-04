import type { AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieHumanArmSources } from "../../../generation/AutoMovieHumanArmSources";
import { AutoMovieHumanFootToeSources } from "../../../generation/AutoMovieHumanFootToeSources";

export function names(): string[] {
  return (["left", "right"] as const).flatMap(
    (side: AutoMovieHumanSide): string[] => [
      "leg." + side,
      "arm." + side,
      "foot." + side,
      ...AutoMovieHumanArmSources.names(side),
      ...AutoMovieHumanFootToeSources.names(side),
    ],
  );
}
