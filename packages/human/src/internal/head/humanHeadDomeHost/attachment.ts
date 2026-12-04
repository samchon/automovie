import { AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadDomeHost, IAutoMovieLoftViewSource, IAutoMovieViewPart } from "@automovie/interface";

import { locate } from "./locate";

export function attachment(
  parent: IAutoMovieViewPart,
  point: AutoMovieVector3Tuple,
): IAutoMovieHumanHeadDomeHost.IHost {
  const admitted: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieEngineLoftViewSource.create(parent);
  if (admitted === null || admitted.source === null)
    throw new Error(
      `Dome parent ${parent.name} has no admitted original direct field`,
    );
  return locate(parent, admitted.source, point);
}
