import type { IAutoMovieHumanLimbRest } from "@automovie/interface";

import * as implementation from "../internal/kinematics/humanLimbRest";

/** Pure sided rest definitions shared by source authors and the full skeleton. */
export namespace AutoMovieHumanLimbRest {
  /**
   * Own one invocation's actual sided numerical rest records, without a whole
   * skeleton.
   */
  export function create(
    input: IAutoMovieHumanLimbRest.IInput,
  ): IAutoMovieHumanLimbRest.IOutput {
    return implementation.create(input);
  }
}
