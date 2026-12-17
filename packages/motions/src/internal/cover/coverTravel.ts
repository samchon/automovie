import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { prepareMotionTravel } from "../motion-compiler/composition/prepareMotionTravel";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/**
 * Walk `route` in one fixed `move` phase on the route's own gait clock and
 * plants, citing the cover `defaults` it read.
 */
export function coverTravel(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IRoute,
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): ReturnType<typeof prepareHumanSupportedAction> {
  const travel: ReturnType<typeof prepareMotionTravel> = prepareMotionTravel(
    context,
    route,
  );
  const measured: typeof travel.measured = travel.measured;
  if (measured.value === null) return noHumanMotionValue(measured);
  const { duration: seconds }: typeof measured.value = measured.value;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<"move" | "start" | "end">, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [{ name: "move", length: seconds, fixed: true, event: false }],
    },
  );
  if (!timing.success)
    return withContactWarnings({ ...timing, errors: measured.success ? timing.errors : [...measured.errors, ...timing.errors] }, measured);
  const phases: IAutoMovieMotionHumanPhases<"move" | "start" | "end"> = timing.value;
  const support: ReturnType<typeof travel.place> = travel.place(
    {
      phases,
      start: "start",
      end: "end",
    },
    timing,
  );
  return prepareHumanSupportedAction(
    context,
    phases,
    support,
    (
      base: IAutoMovieMotionHumanPreparedPart,
    ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        yields: [],
        phases,
        base,
        parts: defaults.length === 0 ? [] : [prepareHumanPart({ defaults })],
      }),
  );
}
