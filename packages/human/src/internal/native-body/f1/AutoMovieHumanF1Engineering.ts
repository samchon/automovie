import type { IHumanEngineeringParams } from "../engineering-cases/IHumanEngineeringParams";
import { resolveHumanEngineeringCases } from "../engineering-cases/resolveHumanEngineeringCases";
import type { IAutoMovieHumanF1Engineering } from "../f1-contracts/IAutoMovieHumanF1Engineering";
import type { IAutoMovieHumanF1NativeLaw } from "../f1-contracts/IAutoMovieHumanF1NativeLaw";
import { HUMAN_F1_ENGINEERING_PARAMS } from "./HUMAN_F1_ENGINEERING_PARAMS";

/** Shared source-field conversion for the campaign's explicit engineering falsifiers. */
export namespace AutoMovieHumanF1Engineering {
  /**
   * Resolve the original five tape-driven engineering cases and distinct direct-field falsifiers.
   *
   * A bust tape target is not converted: it needs a change of the breast mound, which is split between the trunk's
   * tape hull, two reliefs and a rigid cap and has no single representation yet. "bust-only" therefore stays
   * explicitly unavailable with that diagnostic, and "all-site" scales the wall calipers and the cap's base by
   * their site ratios, checks every wall tape, and records the bust tape as the one unmet, named check. No
   * projection is solved and no wall caliper is changed to meet a bust target.
   */
  export function resolve(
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
}
