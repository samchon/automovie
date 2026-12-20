import type { IAutoMovieConstructionOutlineParameter } from "@automovie/interface";

import { parameterJetTerms } from "./parameterJetTerms";

/**
 * First two parameter derivatives in station, `null` at a singular endpoint.
 */
export function jet(
  parameter: IAutoMovieConstructionOutlineParameter | undefined,
  station: number,
  terms: ReturnType<typeof parameterJetTerms> = parameterJetTerms(
    parameter,
    station,
  ),
): [number, number] | null {
  return terms === null ? null : [1 / terms[0], terms[1] / terms[2]];
}
