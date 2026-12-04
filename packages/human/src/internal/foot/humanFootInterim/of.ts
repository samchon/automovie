import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanFootFrame, IAutoMovieHumanFootPart, IAutoMovieHumanLegWalk } from "@automovie/interface";

import { prepare } from "./prepare";

export function of(
  name: "left" | "right",
  d: IAutoMovieHumanFootFrame.IDimensions,
  ankle: AutoMovieVector3Tuple,
  leg: IAutoMovieHumanLegWalk.IDefinition,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): IAutoMovieHumanFootPart.IInput {
  return prepare(name, d, ankle, leg, measures, scale).foot;
}
