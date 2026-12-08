import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  prepareHumanBendSearchStrainOf,
} from "./prepareHumanBendSearchStrainOf";

/** Read strain on the fitted arm chain at a chosen hand rotation. */
export function prepareHumanBendFittedStrain(
  props: IAutoMovieMotionHumanHand.IStrainOfProps,
):
  | ((
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      lowerWorld: IAutoMovieQuaternion,
    ) => number)
  | null {
  const strain: ReturnType<typeof prepareHumanBendSearchStrainOf> =
    prepareHumanBendSearchStrainOf(props.body, props.side);
  return strain === null ? null : strain(props.rotation);
}
