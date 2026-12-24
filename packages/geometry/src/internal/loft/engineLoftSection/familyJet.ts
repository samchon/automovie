import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionNative } from "../../../geometry/loft/IAutoMovieLoftSectionNative";
import type { ILoftSectionBasis } from "../engineLoftSectionBasis/ILoftSectionBasis";
import { jet as basisJet } from "../engineLoftSectionBasis/jet";
import { jet as nativeJet } from "../engineLoftSectionNative/jet";
import type { Family } from "./Family";

/** Read a retained endpoint family's complete local jet. */
export function familyJet(
  field: Family,
): IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>, IAutoMovieGeometryError, null> {
  if (field.kind === "native") return nativeJet(field.inputs);
  const basis: ILoftSectionBasis.IPrepared = {
    kind: "jet",
    order: field.order,
    rows: field.rows,
  };
  return {
    success: true,
    value: (
      phi: number,
    ): IAutoMovieResult<IAutoMovieLoftSectionJet, IAutoMovieGeometryError, null> =>
      ({ success: true, value: basisJet(basis, phi) }),
  };
}
