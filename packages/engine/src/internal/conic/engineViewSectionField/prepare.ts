import type { IAutoMovieConicArcField, IAutoMovieConicFieldJet, IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConicPreparation } from "../../../geometry/AutoMovieEngineConicPreparation";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

import { failure } from "./failure";

/**
 * Prepare extent and effective shoulder jets at one regular station.
 *
 * Each quarter supplies `[value, first, second]` over the station in
 * millimetres. The first invalid input returns its field and quarter
 * diagnostic.
 */
export function prepare(
  extents: readonly IAutoMovieViewSectionField.IStationJet[],
  shoulders: readonly IAutoMovieViewSectionField.IStationJet[],
): IAutoMovieViewSectionField.IPrepared | IAutoMovieConicArcField.IFailure {
  if (extents.length !== 4 || shoulders.length !== 4)
    return failure(
      "A regular section field needs four positive extent 2-jets and four shoulder 2-jets inside (0,1).",
    );
  for (let q: number = 0; q < 4; q++) {
    const extent: IAutoMovieViewSectionField.IStationJet | undefined =
      extents[q];
    if (!stationJet(extent) || extent[0] <= 0)
      return failure(
        `A regular section field needs a positive extent ${q} 2-jet.`,
      );
    const shoulder: IAutoMovieViewSectionField.IStationJet | undefined =
      shoulders[q];
    if (!stationJet(shoulder) || shoulder[0] <= 0 || shoulder[0] >= 1)
      return failure(
        `A regular section field needs a shoulder ${q} 2-jet inside (0,1).`,
      );
  }
  const e: IAutoMovieConicFieldJet.IJet[] = extents.map(
    AutoMovieEngineConicFieldJet.fromStation,
  );
  const r: IAutoMovieConicFieldJet.IJet[] = shoulders.map(
    AutoMovieEngineConicFieldJet.fromStation,
  );
  const source: IAutoMovieViewConic.ICurve<IAutoMovieConicFieldJet.IJet> =
    AutoMovieEngineConicPreparation.source(e, r);
  if (source.failure !== null) return failure(source.failure);
  return {
    success: true,
    source,
    geometry: AutoMovieEngineViewConic.primal(
      AutoMovieEngineConicFieldJet.AD,
      source,
    ),
  };
}

/** Read a regular station jet's three scalars. */
function stationJet(
  value: readonly number[] | undefined,
): value is IAutoMovieViewSectionField.IStationJet {
  return value !== undefined && value.length === 3;
}
