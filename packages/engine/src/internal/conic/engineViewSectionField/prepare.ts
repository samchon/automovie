import type { IAutoMovieConicArcField, IAutoMovieConicFieldJet, IAutoMovieViewConic, IAutoMovieViewSectionField } from "@automovie/interface";
import { AD } from "../engineConicFieldJet/AD";
import { fromStation } from "../engineConicFieldJet/fromStation";
import { source as prepareSource } from "../engineConicPreparation/source";
import { primal } from "../engineViewConic/primal";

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
    if (extents[q]![0] <= 0)
      return failure(
        `A regular section field needs a positive extent ${q} 2-jet.`,
      );
    if (shoulders[q]![0] <= 0 || shoulders[q]![0] >= 1)
      return failure(
        `A regular section field needs a shoulder ${q} 2-jet inside (0,1).`,
      );
  }
  const e: IAutoMovieConicFieldJet.IJet[] = extents.map(
    fromStation,
  );
  const r: IAutoMovieConicFieldJet.IJet[] = shoulders.map(
    fromStation,
  );
  const source: IAutoMovieViewConic.ICurve<IAutoMovieConicFieldJet.IJet> =
    prepareSource(e, r);
  if (source.failure !== null) return failure(source.failure);
  return {
    success: true,
    source,
    geometry: primal(
      AD,
      source,
    ),
  };
}

