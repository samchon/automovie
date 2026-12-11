import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedomSlab,
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanSlipRing,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../authoring/AutoMovieMotionHumanCustody";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * The hole's axis in the hand's frame, for the placement owner to free its
 * roll without tilting it off the finger. The placement refuses a missing
 * hold itself.
 */
export function ringRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSlipRing>,
  side: AutoMovieHumanSide,
): IAutoMovieResult<IAutoMovieMotionContactFreedomSlab | undefined, IAutoMovieMotionError, null> {
  const held: IAutoMovieMotionHumanCustody.ICustody | null =
    AutoMovieMotionHumanCustody.held(context, {
      prop: context.params.prop,
      time: 0,
    });
  if (held?.side !== side) return { success: true, value: undefined };
  const wear: IAutoMovieAffordance | undefined = context.prop(context.params.prop).prop
    .affordances?.find((site) => site.id === "wear" && site.kind === "socket");
  if (wear === undefined)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "opening",
      value: "wear",
      reason: "the wearable does not declare a compatible contact",
      fix: "use a staged ring with a wear socket",
    }, context.offset);
  return { success: true, value: {
    type: "slab",
    normal: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        held.offset.rotation,
        wear.frame.rotation,
      ),
      { x: 0, y: 1, z: 0 },
    ),
  } };
}
