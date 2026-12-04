import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanFootFrame, IAutoMovieHumanFootToeSources, IAutoMovieHumanLegWalk, IAutoMovieHumanToePart } from "@automovie/interface";

import { prepare } from "./prepare";

export function toes(
  name: "left" | "right",
  d: IAutoMovieHumanFootFrame.IDimensions,
  ankle: AutoMovieVector3Tuple,
  leg: IAutoMovieHumanLegWalk.IDefinition,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): IAutoMovieHumanToePart.IInput[] {
  return prepare(name, d, ankle, leg, measures, scale).toes.map(
    (
      toe: IAutoMovieHumanFootToeSources.ICandidate,
    ): IAutoMovieHumanToePart.IInput => toe.part,
  );
}
