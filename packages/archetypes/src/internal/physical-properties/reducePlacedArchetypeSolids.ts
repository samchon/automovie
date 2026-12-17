import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import type { IArchetypeMassArithmeticNormalizationResult } from "./IArchetypeMassArithmeticNormalizationResult";
import type { IPlacedArchetypeSolid } from "./IPlacedArchetypeSolid";
import { finishPlacedArchetypeMass } from "./finishPlacedArchetypeMass";
import { normalizationArchetypeMassArithmetic } from "./normalizationArchetypeMassArithmetic";
import { vectorMeanArchetypeMassArithmetic } from "./vectorMeanArchetypeMassArithmetic";

/** Normalize shares and compute moments in the original part order. */
export function reducePlacedArchetypeSolids(
  mass: number,
  solids: readonly IPlacedArchetypeSolid[],
): AutoMovieArchetypeMass.IProperties {
  const solidWeights: number[] = solids.map((solid) => solid.share);
  const solidCentres: IAutoMovieVector3[] = solids.map((solid) => solid.centre);
  const normalized: IArchetypeMassArithmeticNormalizationResult =
    normalizationArchetypeMassArithmetic(solidWeights);
  const centre: IAutoMovieVector3 = vectorMeanArchetypeMassArithmetic(
    solidCentres,
    solidWeights,
  );
  return finishPlacedArchetypeMass(mass, solids, normalized, centre);
}
