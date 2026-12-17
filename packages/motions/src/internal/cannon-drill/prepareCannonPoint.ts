import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { AutoMovieMotionHumanTouch } from "../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Prepare pointing the field gun: elevating or depressing the tube by turning
 * the elevating screw, or holding the trail handspike to traverse the piece.
 */
export function prepareCannonPoint(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCannon.IPoint>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const params: AutoMovieMotionHumanCannon.IPoint = context.params;
  if (params.kind === "elevate") {
    if (params.turn === 0)
      return refuseHumanMotion(
        {
          kind: "parameter",
          performer: context.subject,
          axis: "turn",
          value: params.turn,
          feasible: null,
          reason: "elevating screw turn must be nonzero",
          fix: "supply a nonzero turn angle in degrees",
        },
        context.offset,
      );
    return AutoMovieMotionHumanAffordance.operate({
      ...context,
      params: {
        kind: {
          kind: "knob",
          at: {
            kind: "prop",
            subject: params.gun,
            point: params.socket ?? "screw",
          },
          turn: params.turn,
        },
        ...(params.hand === undefined ? {} : { hand: params.hand }),
        ...(params.manner === undefined ? {} : { manner: params.manner }),
        ...(params.balance === undefined ? {} : { balance: params.balance }),
      },
    });
  }
  if (params.hold !== undefined) {
    const admitted: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange("hold", params.hold, {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
      });
    if (!admitted.success)
      return humanValidationFailure(context, admitted.errors);
  }
  return AutoMovieMotionHumanTouch.touch({
    ...context,
    params: {
      target: {
        kind: "prop",
        subject: params.gun,
        point: params.socket ?? "handspike",
      },
      kind: "hold",
      ...(params.hand === undefined ? {} : { hand: params.hand }),
      ...(params.hold === undefined ? {} : { hold: params.hold }),
      ...(params.manner === undefined ? {} : { manner: params.manner }),
      ...(params.balance === undefined ? {} : { balance: params.balance }),
    },
  });
}
