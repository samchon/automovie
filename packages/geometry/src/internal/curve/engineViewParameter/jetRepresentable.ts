import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { parameterJetTerms } from "./parameterJetTerms";

/**
 * Tell whether `jet`'s quotients are representable at a station.
 *
 * Near a pole or endpoint the root underflows so far that dividing by it
 * overflows.
 */
export function jetRepresentable(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
  terms: ReturnType<typeof parameterJetTerms> = parameterJetTerms(
    parameter,
    station,
  ),
): boolean {
  return (
    terms === null ||
    (terms[0] >= 1 / Number.MAX_VALUE &&
      terms[2] >= Math.abs(terms[1]) / Number.MAX_VALUE)
  );
}
