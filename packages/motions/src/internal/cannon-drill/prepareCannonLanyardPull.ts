import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { CANNON_FRICTION_PRIMER_WIRE_TRAVEL } from "./CANNON_FRICTION_PRIMER_WIRE_TRAVEL";

/**
 * Prepare No. 4 drawing the field gun's lanyard toggle back by the friction
 * primer wire's travel to fire the piece (`strokeEnd` is the ignition instant).
 */
export function prepareCannonLanyardPull(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCannon.IPullLanyard>,
): ReturnType<typeof AutoMovieMotionHumanAffordance.operate> {
  const params: AutoMovieMotionHumanCannon.IPullLanyard = context.params;
  const travel: number = params.travel ?? CANNON_FRICTION_PRIMER_WIRE_TRAVEL;
  const admitted: ReturnType<typeof admitHumanNumericRange> =
    admitHumanNumericRange("travel", travel, {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "m",
    });
  if (!admitted.success)
    return humanValidationFailure(context, admitted.errors);
  return AutoMovieMotionHumanAffordance.operate({
    ...context,
    params: {
      kind: {
        kind: "slider",
        at: {
          kind: "prop",
          subject: params.gun,
          point: params.socket ?? "lanyard",
        },
        travel: admitted.value,
      },
      ...(params.hand === undefined ? {} : { hand: params.hand }),
      ...(params.manner === undefined ? {} : { manner: params.manner }),
      ...(params.balance === undefined ? {} : { balance: params.balance }),
    },
  });
}
