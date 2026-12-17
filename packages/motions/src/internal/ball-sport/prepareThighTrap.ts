import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanThighTrap,
} from "@automovie/interface";

import type { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import type { IThighTrapPlan } from "./IThighTrapPlan";
import { THIGH_TRAP } from "./THIGH_TRAP";
import { planThighTrap } from "./planThighTrap";

/** Prepare a one-leg reception against the raised thigh's collider. */
export function prepareThighTrap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThighTrap>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const planned: ReturnType<typeof planThighTrap> = planThighTrap(context);
  if (!planned.success) return planned;
  const { phases, support, strike }: IThighTrapPlan = planned.value;
  // A refused support never reaches the strike.
  const prepared: ReturnType<typeof prepareHumanSupportedAction> = THIGH_TRAP(
    context,
    {
      clocks: [phases],
      operands: [
        { type: "support", props: support },
        { type: "custodyStrike", props: strike },
      ],
    },
  );
  return planned.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...planned.warnings, ...(prepared.warnings ?? [])],
      };
}
