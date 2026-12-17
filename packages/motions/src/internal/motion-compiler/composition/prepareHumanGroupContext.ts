import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
} from "@automovie/interface";

import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import type { HumanSlot } from "./HumanSlot";
import { readHumanLayers } from "./readHumanLayers";
import { selectHumanSlots } from "./selectHumanSlots";

/** Materialize the admitted layers once for a nonempty group of complete rows. */
export function prepareHumanGroupContext(
  context: IAutoMovieMotionHumanActionContext,
  base: IAutoMovieMotionHumanAuthoring.IPartOutcome,
  parts: readonly HumanSlot[],
  over: readonly number[],
): IAutoMovieMotionHumanActionContext {
  return extendHumanAuthoringContext(
    context,
    readHumanLayers(selectHumanSlots(over, base, parts)!),
  );
}
