import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanPartHandShape,
} from "@automovie/interface";

import type { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { compileHammerHeldTurn } from "../motion-compiler/composition/compileHammerHeldTurn";
import { SIDES } from "../reference-frames/SIDES";
import type { IHammerTurnPlan } from "./IHammerTurnPlan";
import { compileHammerBareTurn } from "./compileHammerBareTurn";
import { planHammerTurn } from "./planHammerTurn";

/** Place the heel-ball transfer, returning foot and the optional release. */
export function prepareHammerTurn(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHammerTurn>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const p: IAutoMovieMotionHumanHammerTurn = context.params;
  const planned: ReturnType<typeof planHammerTurn> = planHammerTurn(context);
  if (!planned.success) return planned;
  const { phases, support, decisive }: IHammerTurnPlan = planned.value;
  const release: boolean = p.release === true;
  const { implement }: IAutoMovieMotionHumanHammerTurn = p;
  let prepared: ReturnType<typeof prepareHumanSupportedAction>;
  if (implement === undefined)
    prepared = compileHammerBareTurn[release ? 1 : 0]!(context, {
      clocks: [phases],
      operands: [
        { type: "support", props: support },
        ...SIDES.flatMap((
          side: AutoMovieHumanSide,
        ): IAutoMovieMotionHumanPartHandShape<string>[] => [
          {
            type: "handShape",
            props: { side, shape: "fist", start: "start", ...(release ? { end: "release" } : {}) },
          },
          ...(release
            ? [{ type: "handShape", props: { side, shape: "flat", start: "release" } } satisfies IAutoMovieMotionHumanPartHandShape<string>]
            : []),
        ]),
      ],
      decisive,
    });
  else prepared =
    compileHammerHeldTurn(context, phases, support, implement, release, decisive);
  return planned.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...planned.warnings, ...(prepared.warnings ?? [])],
      };
}
