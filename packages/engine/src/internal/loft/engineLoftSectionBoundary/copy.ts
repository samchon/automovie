import type { IAutoMovieLoftViewRead, IAutoMovieViewSectionField } from "@automovie/interface";

/*
 * The original exact endpoint data is never replaced by inverse-transform
 * rounding.
 */
export function copy(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftViewRead.IJets {
  return {
    extents: inputs.extents.map(
      (jet: IAutoMovieViewSectionField.IStationJet): IAutoMovieViewSectionField.IStationJet => [
        ...jet,
      ],
    ),
    shoulders: inputs.shoulders.map(
      (jet: IAutoMovieViewSectionField.IStationJet): IAutoMovieViewSectionField.IStationJet => [
        ...jet,
      ],
    ),
  };
}
