import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { KNEEL_BALANCE } from "./KNEEL_BALANCE";
import { KNEEL_INTERRUPTS } from "./KNEEL_INTERRUPTS";

/**
 * Lower onto the requested knee support, hold, and rise if requested.
 */
export function everydayKneel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const kneel: ReturnType<typeof AutoMovieMotionHumanBase.prepareKneelTransition> =
    AutoMovieMotionHumanBase.prepareKneelTransition(context, context.params);
  if (kneel.value === null) return noHumanMotionValue(kneel);
  const { phases, base, decisive, yields }: IAutoMovieMotionHumanBase.IPreparedKneelTransition = kneel.value;
  if (kneel.success)
    return prepareHumanBaseOnly(context, {
      clocks: [phases],
      parts: [{ ...kneel, value: base }],
      interrupts: KNEEL_INTERRUPTS,
      yields: UPPER_BODY_YIELDS,
      balance: KNEEL_BALANCE,
      ...(decisive === undefined ? {} : { decisive }),
    });
  // A refused transition keeps its own yields.
  return prepareHumanBaseOnly(context, {
    clocks: [phases],
    parts: [{ ...kneel, value: base }],
    ...(yields === undefined ? {} : { yields }),
  });
}
