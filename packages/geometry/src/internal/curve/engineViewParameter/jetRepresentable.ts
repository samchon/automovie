import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { dividesBinary64 } from "./dividesBinary64";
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
    (dividesBinary64(1, terms[0]) && dividesBinary64(terms[1], terms[2]))
  );
}
