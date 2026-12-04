import { AutoMovieEngineLoftViewSource } from "@automovie/engine";
import type { IAutoMovieHumanSiteControls, IAutoMovieLoftViewSource } from "@automovie/interface";

export function native(
  name: string,
  scalars: IAutoMovieLoftViewSource.IInput,
): IAutoMovieHumanSiteControls.IControls["field"] {
  let retained: IAutoMovieLoftViewSource.ISource | undefined;
  return (): IAutoMovieLoftViewSource.ISource => {
    if (retained !== undefined) return retained;
    const admitted: IAutoMovieLoftViewSource.IResult | null =
      AutoMovieEngineLoftViewSource.create(scalars);
    if (admitted === null || admitted.source === null)
      throw new Error(
        `The actual ${name} has no direct original field: ${JSON.stringify(admitted)}`,
      );
    retained = admitted.source;
    return retained;
  };
}
