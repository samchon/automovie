import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";

/**
 * Walk `route` in one fixed `move` phase on the route's own gait clock and
 * plants, citing the cover `defaults` it read.
 */
export function coverTravel(
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanBase.IRoute,
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): ReturnType<typeof prepareHumanSupportedAction> {
  const measured: ReturnType<typeof AutoMovieMotionHumanBase.route> = AutoMovieMotionHumanBase.route(context, route);
  if (measured.value === null) return noHumanMotionValue(measured);
  const { duration: seconds }: typeof measured.value = measured.value;
  const phases: IAutoMovieMotionHumanPhases<"move" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "move", length: seconds, fixed: true, event: false }],
    });
  const travelled: ReturnType<typeof AutoMovieMotionHumanBase.travel> = AutoMovieMotionHumanBase.travel(context, {
      ...route,
      phases,
      start: "start",
      end: "end",
  });
  const warnings = [...(measured.warnings ?? []), ...(travelled.warnings ?? [])];
  const metadata = warnings.length === 0 ? {} : { warnings };
  const support = measured.success
    ? { ...travelled, ...metadata }
    : { ...measured, value: travelled.value,
        errors: [...measured.errors, ...(travelled.success ? [] : travelled.errors)],
        ...metadata,
      };
  return prepareHumanSupportedAction(context, phases, support, (base) => AutoMovieMotionHumanAuthoring.prepareResult(context, {
    yields: [],
    phases,
    base,
    parts: defaults.length === 0 ? [] : [prepareHumanPart({ defaults })],
  }));
}
