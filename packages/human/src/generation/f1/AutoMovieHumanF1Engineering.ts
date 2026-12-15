import type {
  IAutoMovieHumanF1Engineering,
  IAutoMovieHumanF1NativeLaw,
} from "@automovie/interface";

import { humanF1EngineeringResolve } from "../../internal/native-body/f1-engineering/humanF1EngineeringResolve";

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
    measure: (fields: IAutoMovieHumanF1NativeLaw.IFields) => IAutoMovieHumanF1Engineering.IReading,
    tolerance: number,
  ): IAutoMovieHumanF1Engineering.IResolvedCase[] {
    return humanF1EngineeringResolve(base, baseline, measure, tolerance);
  }
}
