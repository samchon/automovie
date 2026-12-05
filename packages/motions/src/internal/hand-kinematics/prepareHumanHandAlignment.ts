import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { HumanHandAxis } from "./HumanHandAxis";
import {
  composeHumanHandAlignment as composed,
} from "./composeHumanHandAlignment";
import { humanHandAlignmentBasis as basis } from "./humanHandAlignmentBasis";

/**
 * Prepare the fixed inverse rest basis once. Each world-frame read projects
 * its own forward direction, refuses a parallel frame and composes the same
 * normalized rotation as the direct entry for admitted geometry.
 */
export function prepareHumanHandAlignment(
  rest: Pick<
    IAutoMovieMotionHumanHand.IFrame,
    HumanHandAxis
  >,
): (
  world: Pick<
    IAutoMovieMotionHumanHand.IFrame,
    HumanHandAxis
  >,
) => IAutoMovieQuaternion {
  const fixed: Pick<
    IAutoMovieMotionHumanHand.IFrame,
    HumanHandAxis
  > = {
    normal: { ...rest.normal },
    forward: { ...rest.forward },
  };
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    basis(fixed),
  );
  return (
    world: Pick<
      IAutoMovieMotionHumanHand.IFrame,
      HumanHandAxis
    >,
  ): IAutoMovieQuaternion => {
    const into: IAutoMovieQuaternion = basis(world);
    return composed(into, inverse);
  };
}
