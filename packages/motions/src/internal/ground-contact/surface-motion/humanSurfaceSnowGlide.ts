import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSurface,
  IAutoMovieMotionHumanSurfaceSnowGlide,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { prepareActionSummary } from "../../action-preparation/prepareActionSummary";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { normalizeSnowGlide } from "../../snow/normalizeSnowGlide";
import { planSnowGlide } from "../../surface-glide/planSnowGlide";
import { HUMAN_SURFACE_AT_END } from "./HUMAN_SURFACE_AT_END";
import { HUMAN_SURFACE_YIELDS } from "./HUMAN_SURFACE_YIELDS";

/**
 * Traverse a snow plane through an edge change or a Nordic pole stroke.
 */
export function humanSurfaceSnowGlide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.ISnowGlideParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const params: IAutoMovieMotionHumanSurfaceSnowGlide = normalizeSnowGlide(
    context.params,
  );
  const planned: ReturnType<typeof planSnowGlide> = planSnowGlide({
    ...context,
    params,
  });
  if (planned.value === null) return noHumanMotionValue(planned);
  const prepared: ReturnType<typeof prepareActionSummary> = prepareActionSummary(context, {
    summaries: [planned.value.phases],
    parts: [planned.value.base],
    tails: [planned.value.parts],
    interrupts: HUMAN_SURFACE_AT_END,
    yields: HUMAN_SURFACE_YIELDS,
  });
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(planned.warnings ?? []),
    ...(prepared.warnings ?? []),
  ];
  const result: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = planned.success
    ? prepared
    : {
        ...planned,
        value: prepared.value,
        errors: prepared.success
          ? planned.errors
          : [...planned.errors, ...prepared.errors],
      };
  return warnings.length === 0 ? result : { ...result, warnings };
}
