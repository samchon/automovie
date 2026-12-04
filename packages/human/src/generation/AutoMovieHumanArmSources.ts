import type { IAutoMovieHumanArmSources } from "@automovie/interface";

import * as implementation from "../internal/arm/humanArmSources";

/**
 * Arm and hand original factories from direct rest/attachment definitions,
 * before any trunk or skeleton assembly.
 */
export namespace AutoMovieHumanArmSources {
  /**
   * Enumerate the same digit keys the source factories use, without preparing
   * geometry.
   */
  export function names(
    side: IAutoMovieHumanArmSources.IInput["side"],
  ): string[] {
    return implementation.names(side);
  }

  /**
   * Prepare this side's actual arm laws once; no leg, foot, trunk or opposite
   * arm is evaluated.
   */
  export function create(
    input: IAutoMovieHumanArmSources.IInput,
  ): IAutoMovieHumanArmSources.IOutput {
    return implementation.create(input);
  }
}
