import type {
  IAutoMovieLoftViewRead,
  IAutoMovieViewSectionField,
} from "@automovie/interface";

/**
 * Copy exact endpoint inputs, never round-tripping them through the transform.
 */
export function copy(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftViewRead.IJets {
  return {
    extents: inputs.extents.map(
      (
        jet: IAutoMovieViewSectionField.IStationJet,
      ): IAutoMovieViewSectionField.IStationJet => [
        ...jet,
      ],
    ),
    shoulders: inputs.shoulders.map(
      (
        jet: IAutoMovieViewSectionField.IStationJet,
      ): IAutoMovieViewSectionField.IStationJet => [
        ...jet,
      ],
    ),
  };
}
