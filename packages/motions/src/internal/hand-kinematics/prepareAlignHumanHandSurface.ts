import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  HUMAN_HAND_ALIGNMENT_PARALLEL as PARALLEL,
} from "./HUMAN_HAND_ALIGNMENT_PARALLEL";
import type { HumanHandAxis } from "./HumanHandAxis";
import {
  composeHumanHandAlignment as composed,
} from "./composeHumanHandAlignment";
import { humanHandAlignmentBasis as basis } from "./humanHandAlignmentBasis";
import {
  projectHumanHandAlignment as projected,
} from "./projectHumanHandAlignment";

/**
 * Align the surface's normal exactly and its forward across that normal.
 * World-frame admission precedes rest-frame admission, as in HumanHand.align.
 * Parameter rest: The surface in the hand's rest frame.
 * Returns: The reader of the rotation from the surface in the world; a rest frame
 * whose axes are parallel is refused there, after the world's.
 */
export function prepareAlignHumanHandSurface(
  rest: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
): (
  world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
) => IAutoMovieQuaternion {
  const own: IAutoMovieQuaternion | undefined = projected(rest);
  const inverse: IAutoMovieQuaternion | undefined =
    own === undefined ? undefined : AutoMovieEngineQuaternion.inverse(own);
  return (
    world: Pick<IAutoMovieMotionHumanHand.IFrame, HumanHandAxis>,
  ): IAutoMovieQuaternion => {
    const into: IAutoMovieQuaternion = basis(world);
    if (inverse === undefined) throw new Error(PARALLEL);
    return composed(into, inverse);
  };
}
