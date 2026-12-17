import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { retainCannonHeldTool } from "./retainCannonHeldTool";

/**
 * Prepare a field-gun bore insertion and withdrawal (sponging or ramming) by
 * delegating to `AutoMovieMotionHumanAffordance.operate` in `insert` mode.
 */
export function prepareCannonBoreInsert(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCannon.IBoreInsert>,
  defaultTip: "sponge" | "rammer",
): ReturnType<typeof AutoMovieMotionHumanAffordance.operate> {
  const params: AutoMovieMotionHumanCannon.IBoreInsert = context.params;
  if (params.depth !== undefined) {
    const admitted: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange("depth", params.depth, {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
      });
    if (!admitted.success)
      return humanValidationFailure(context, admitted.errors);
  }
  const result: ReturnType<typeof AutoMovieMotionHumanAffordance.operate> =
    AutoMovieMotionHumanAffordance.operate({
      ...context,
      params: {
        kind: {
          kind: "insert",
          prop: params.rammer,
          tip: params.tip ?? defaultTip,
          into: {
            kind: "prop",
            subject: params.gun,
            point: params.socket ?? "muzzle",
          },
          ...(params.depth === undefined ? {} : { depth: params.depth }),
          withdraw: true,
        },
        ...(params.hand === undefined ? {} : { hand: params.hand }),
        ...(params.manner === undefined ? {} : { manner: params.manner }),
        ...(params.balance === undefined ? {} : { balance: params.balance }),
      },
    });
  if (!result.success) return result;
  return {
    ...result,
    value: retainCannonHeldTool(
      context,
      result.value,
      params.rammer,
      params.hand,
    ),
  };
}
