import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieVector3,
} from "@automovie/interface";

import { halfBreadth as humanHandHalfBreadth } from "../hand-placement/human-hand/halfBreadth";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { HUMAN_CONTACT_HOOK_DIAGONAL } from "../touch-placement/HUMAN_CONTACT_HOOK_DIAGONAL";
import type { IHumanContactFreedomProps } from "./IHumanContactFreedomProps";

/**
 * The freedom of a hand holding an affordance.
 * Parameter props: The hand, the affordance and the closed grip's frame.
 * Returns: The freedom.
 */
export function humanContactFreedom(props: IHumanContactFreedomProps): IAutoMovieMotionContactFreedom {
  const affordance: IAutoMovieAffordance = props.affordance;
  if (
    affordance.symmetry === "round" &&
    (props.grip === "power" || props.grip === "hook")
  ) {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(props.hand),
        props.axis,
      ),
    );
    const breadth: number | undefined =
      affordance.length === undefined
        ? undefined
        : humanHandHalfBreadth(props.body, props.side);
    const usable: number =
      affordance.length === undefined || breadth === undefined
        ? 0
        : Math.max(0, affordance.length - 2 * breadth) / 2;
    if (props.grip === "hook")
      return {
        type: "hook",
        axis,
        across: AutoMovieEngineVector3.normalize(
          humanHandPrepareOffset(props.body, props.side, "palm", "relaxed")()
            .normal,
        ),
        diagonal: HUMAN_CONTACT_HOOK_DIAGONAL,
      };
    return usable > 0
      ? { type: "cylinder", axis, slide: { back: usable, ahead: usable } }
      : { type: "cylinder", axis };
  }
  if (
    affordance.grip === undefined &&
    (affordance.kind === "surface" ||
      affordance.kind === "ledge" ||
      affordance.kind === "stack-top")
  )
    return {
      type: "slab",
      normal: AutoMovieEngineVector3.normalize(
        humanHandPrepareOffset(props.body, props.side, "palm", "flat")()
          .normal,
      ),
    };
  return { type: "fixed" };
}
