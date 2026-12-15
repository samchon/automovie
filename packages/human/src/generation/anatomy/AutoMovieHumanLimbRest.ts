import type { IAutoMovieHumanLimbRest } from "@automovie/interface";

import { humanLimbRestCreate } from "../../internal/kinematics/limb-rest/humanLimbRestCreate";

/** Pure sided rest definitions shared by source authors and the full skeleton. */
export namespace AutoMovieHumanLimbRest {
  /**
   * Own one invocation's actual sided numerical rest records, without a whole
   * skeleton.
   */
  export function create(
    input: IAutoMovieHumanLimbRest.IInput,
  ): IAutoMovieHumanLimbRest.IOutput {
    return humanLimbRestCreate(input);
  }
}
