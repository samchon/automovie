import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAffordance } from "../../primitives/affordance/AutoMovieMotionHumanAffordance";
import type { AutoMovieMotionHumanCannon } from "../../templates/cannon/AutoMovieMotionHumanCannon";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanTouch } from "../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { CANNON_VENT_DEPTH } from "./CANNON_VENT_DEPTH";
import { retainCannonHeldTool } from "./retainCannonHeldTool";

/**
 * Prepare venting and priming duties at the field gun's breech: pricking the
 * cartridge through the vent with a priming wire, seating a friction primer in
 * the vent socket, or covering the vent while the bore is served.
 */
export function prepareCannonPrime(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCannon.IPrime>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const params: AutoMovieMotionHumanCannon.IPrime = context.params;
  const socket: string = params.socket ?? "vent";
  if (params.kind === "prick") {
    const depth: number = params.depth ?? CANNON_VENT_DEPTH;
    const admitted: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange("depth", depth, {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
      });
    if (!admitted.success)
      return humanValidationFailure(context, admitted.errors);
    const result: ReturnType<typeof AutoMovieMotionHumanAffordance.operate> =
      AutoMovieMotionHumanAffordance.operate({
        ...context,
        params: {
          kind: {
            kind: "insert",
            prop: params.wire,
            tip: params.tip ?? "face",
            into: { kind: "prop", subject: params.gun, point: socket },
            depth: admitted.value,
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
        params.wire,
        params.hand,
      ),
    };
  }
  if (params.kind === "seat") {
    return AutoMovieMotionHumanHandling.putDown({
      ...context,
      params: {
        type: "socket",
        prop: params.primer,
        onto: {
          prop: params.gun,
          point: socket,
          ...(params.via === undefined ? {} : { via: params.via }),
        },
        ...(params.hand === undefined ? {} : { hand: params.hand }),
        ...(params.yaw === undefined ? {} : { yaw: params.yaw }),
        ...(params.rotation === undefined ? {} : { rotation: params.rotation }),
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
      target: { kind: "prop", subject: params.gun, point: socket },
      kind: "hold",
      effector: "fingertips",
      ...(params.hand === undefined ? {} : { hand: params.hand }),
      ...(params.hold === undefined ? {} : { hold: params.hold }),
      ...(params.manner === undefined ? {} : { manner: params.manner }),
      ...(params.balance === undefined ? {} : { balance: params.balance }),
    },
  });
}
