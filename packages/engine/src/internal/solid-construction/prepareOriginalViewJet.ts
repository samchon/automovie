import type {
  IAutoMovieAxis,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { IOriginalViewSection } from "./IOriginalViewSection";
import { readOriginalViewJet } from "./readOriginalViewJet";

/**
 * Bind an immutable original source and axis to a world jet reader.
 *
 * The reader keeps the numeric section it last prepared, so reads at one
 * station prepare it once.
 */
export function prepareOriginalViewJet(
  source: IAutoMovieLoftViewSource.ISource,
  axis: IAutoMovieAxis,
): (
  station: number,
  phase: number,
) => IAutoMovieResult<IAutoMovieSolidSurface.IJet> {
  const last: IOriginalViewSection = {};
  return (
    station: number,
    phase: number,
  ): IAutoMovieResult<IAutoMovieSolidSurface.IJet> =>
    readOriginalViewJet(source, axis, station, phase, last);
}
