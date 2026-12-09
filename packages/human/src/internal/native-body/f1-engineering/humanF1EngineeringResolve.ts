import type {
  IAutoMovieHumanF1Engineering,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

import type { IHumanEngineeringParams } from "../engineering-cases/IHumanEngineeringParams";
import { resolveHumanEngineeringCases } from "../engineering-cases/resolveHumanEngineeringCases";
import { HUMAN_F1_ENGINEERING_PARAMS } from "../f1/HUMAN_F1_ENGINEERING_PARAMS";

/**
 * Resolve F1's engineering falsifier suite by delegating to
 * `resolveHumanEngineeringCases` with `HUMAN_F1_ENGINEERING_PARAMS`.
 */
export function humanF1EngineeringResolve(
  base: IAutoMovieHumanF1NativeLaw.IFields,
  baseline: IAutoMovieHumanF1Engineering.IReading | null,
  measure: (
    fields: IAutoMovieHumanF1NativeLaw.IFields,
  ) => IAutoMovieHumanF1Engineering.IReading,
  tolerance: number,
  params: IHumanEngineeringParams = HUMAN_F1_ENGINEERING_PARAMS,
): IAutoMovieHumanF1Engineering.IResolvedCase[] {
  return resolveHumanEngineeringCases(
    base,
    baseline,
    measure,
    tolerance,
    params,
  );
}
