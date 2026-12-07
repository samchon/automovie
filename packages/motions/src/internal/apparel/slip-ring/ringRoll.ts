import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanSlipRing,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../authoring/AutoMovieMotionHumanCustody";
import { readWardrobeAffordance } from "../hands/readWardrobeAffordance";

/**
 * The hole's axis in the hand's frame, for the placement owner to free its
 * roll without tilting it off the finger. The placement refuses a missing
 * hold itself.
 */
export function ringRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
  side: AutoMovieHumanSide,
): IAutoMovieMotionContactFreedomSlab | undefined {
  const held: IAutoMovieMotionHumanCustody.ICustody | null =
    AutoMovieMotionHumanCustody.held(context, {
      prop: context.params.prop,
      time: 0,
    });
  if (held?.side !== side) return undefined;
  const wear: IAutoMovieAffordance = readWardrobeAffordance(
    context.prop(context.params.prop).prop,
    "wear",
    "socket",
  );
  return {
    type: "slab",
    normal: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        held.offset.rotation,
        wear.frame.rotation,
      ),
      { x: 0, y: 1, z: 0 },
    ),
  };
}
