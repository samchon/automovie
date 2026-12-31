import type { IAutoMovieModelDeclaration, IAutoMoviePartBand } from "@automovie/interface";

import { declareBandRollOf } from "../../internal/primitives/band-roll/declareBandRollOf";

/** Rolling contact surfaces: wheels, rollers, pulleys and casters. */
export namespace AutoMovieArchetypeBandRoll {
  /** One bindable rolling band declaration with symbolic lengths and angles. */
  export type IInput = IAutoMovieModelDeclaration.IBind<IAutoMoviePartBand, string>;

  /**
   * Declare one rolling contact band unchanged.
   *
   * `at` names the round port whose `+Y` is the rolling axis; `axis` names the turning
   * control or joint; `coaxialGap` is in metres, `coaxialAngle` in degrees, `radius` in
   * metres or a port reference, and `interval` in metres along `+Y`.
   */
  export function of(input: IInput): IInput {
    return declareBandRollOf(input);
  }
}
