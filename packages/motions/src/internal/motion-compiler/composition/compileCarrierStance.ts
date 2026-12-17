import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import type { ICarrierStanceRequest } from "./ICarrierStanceRequest";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { carrierStanceFits } from "./carrierStanceFits";
import { compileHumanComposition } from "./compileHumanComposition";
import { sharesTerminalCarrier } from "./sharesTerminalCarrier";

/** Select the stance once. Resolve terminal transfer cuts only for a fully published support. */
export function compileCarrierStance<Kind extends keyof ICarrierStanceRequest>(
  kind: Kind,
  policy: Pick<IAutoMovieMotionHumanComposition["policy"], "family" | "decisive">,
): (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  request: ICarrierStanceRequest[Kind],
  warnings: readonly IAutoMovieMotionError[] | undefined,
  cuts: Pick<IAutoMovieMotionHumanBinding, "yields"> & { interrupts: IAutoMovieMotionHumanPreparedCuts },
) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]> {
  const fit: (typeof carrierStanceFits)[Kind] = carrierStanceFits[kind];
  const compose: IHumanCompositionPlan<string, never>["prepare"] = prepareBuiltinMotion<string>(
    (): IHumanCompositionPlan<string, never>["prepare"] =>
      compileHumanComposition<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [],
        policy,
      }),
  );
  return (
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<string>,
    request: ICarrierStanceRequest[Kind],
    warnings: readonly IAutoMovieMotionError[] | undefined,
    cuts: Pick<IAutoMovieMotionHumanBinding, "yields"> & { interrupts: IAutoMovieMotionHumanPreparedCuts },
  ): ReturnType<typeof compose> => {
    const stance: ReturnType<typeof carrierStanceFits.board> = fit(
      context,
      phases,
      request,
    );
    return compose(context, {
      clocks: [phases],
      parts: [
        warnings === undefined
          ? stance
          : { ...stance, warnings: [...warnings, ...(stance.warnings ?? [])] },
      ],
      get interrupts(): IAutoMovieMotionHumanPreparedCuts {
        return kind === "ride" || (stance.success && sharesTerminalCarrier(stance.value.contacts))
          ? cuts.interrupts
          : {};
      },
      get yields(): typeof cuts.yields {
        return cuts.yields;
      },
    });
  };
}
