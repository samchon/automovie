import { AutoMovieGeometryLoftViewReadOperations } from "../../../operations/AutoMovieGeometryLoftViewReadOperations";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { jet as basisJet } from "../engineLoftSectionBasis/jet";
import { jet as nativeJet } from "../engineLoftSectionNative/jet";

import { withSectionReading } from "../withSectionReading";
import { extension } from "./extension";
import type { ILoftSectionBasis } from "../engineLoftSectionBasis/ILoftSectionBasis";
import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";

const jets = AutoMovieGeometryLoftViewReadOperations.jets;

/** Read a mixed span's opposite law jets at a station. */
export function otherJet(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>, IAutoMovieGeometryError, null> {
  if (span.basis.kind === "view")
    return withSectionReading(jets(span.basis, station), nativeJet);
  const basis: ILoftSectionBasis.IPrepared = extension(
    span,
    station,
    2,
  );
  return {
    success: true,
    value: (
      phi: number,
    ): IAutoMovieResult<IAutoMovieLoftSectionJet, IAutoMovieGeometryError, null> =>
      ({ success: true, value: basisJet(basis, phi) }),
  };
}
