import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionEvent,
} from "@automovie/interface";

import type { IHumanPlanOver } from "../../action-preparation/IHumanPlanOver";
import { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import type { IMotionPlacement } from "./IMotionPlacement";
import type { IMotionPlacementBinding } from "./IMotionPlacementBinding";
import type { IMotionPlacementProjection } from "./IMotionPlacementProjection";
import type { ISummaryMotionPlacement } from "./ISummaryMotionPlacement";
import type { PlaceMotion } from "./PlaceMotion";

/**
 * Place a planned action before demanding its realized duration. Silent
 * summaries need no phase admission. A measured clock consumes the realized
 * prefix and retains any earlier refusal before its own findings.
 */
export function compilePlacedMotion<D extends IMotionPlacement>(
  placement: D,
  compose: IHumanCompositionPlan<string, never>["prepare"],
): PlaceMotion<D extends ISummaryMotionPlacement
  ? "family" | "decisive" | "yields"
  : D extends { readonly yields: "source" } ? "yields" : never> {
  const declaration: IMotionPlacement = { ...placement };
  function place(
    context: IAutoMovieMotionHumanActionContext,
    source: Parameters<typeof placeHumanActionResult>[0],
    binding?: IMotionPlacementBinding,
    prefix: boolean = false,
  ): ReturnType<typeof compose> {
    if (source.value === null) return noHumanMotionValue(source);
    const plan: typeof source.value = source.value;
    const placed: ReturnType<typeof placeHumanActionResult> = placeHumanActionResult(source, context);
    if (placed.value === null) return noHumanMotionValue(placed);
    const motion: typeof placed.value = placed.value;
    if (declaration.type === "summary") {
      const projection: IMotionPlacementProjection | undefined = binding?.project?.(context, plan, motion);
      const hands: typeof motion.hands = projection?.hands;
      const part: ReturnType<typeof prepareHumanPlan> = prepareHumanPlan(
        hands === undefined ? motion : { ...motion, hands }, projection?.over,
      );
      return compose(context, {
        summaries: [{ end: motion.end, events: (): [] => [] }],
        parts: [{ ...placed, value: part }],
        interrupts: placed.success ? binding?.interrupts : undefined,
        family: binding?.family,
        yields: binding?.yields,
        decisive: placed.success ? projection?.decisive ?? binding?.decisive : undefined,
      });
    }
    const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
      prepareAuthoredHumanPhaseSequenceResult<string>(context, {
        phases: [{ name: declaration.phase, length: motion.end, fixed: true, event: false }],
      });
    if (!timed.success) {
      const errors: typeof timed.errors = placed.success ? timed.errors : [...placed.errors, ...timed.errors];
      return withContactWarnings({ ...timed, errors }, placed);
    }
    const over: IHumanPlanOver | undefined = declaration.overlay?.(context, plan, motion.end);
    const yields: typeof plan.yields = declaration.yields === "source" ? plan.yields ?? binding?.yields : undefined;
    const event: IAutoMovieMotionEvent | undefined = placed.success && !prefix ? binding?.event : undefined;
    const part: ReturnType<typeof prepareHumanPlan> = prepareHumanPlan(
      event === undefined ? motion : { ...motion, events: [...motion.events, { name: event.name, time: event.time }] },
      over,
    );
    const decisive: string | undefined = declaration.decisive === "none" || (!placed.success && declaration.merge === "part")
      ? undefined : declaration.decisive === "contact" ? plan.contact : motion.decisive;
    const result: ReturnType<typeof compose> = withContactWarnings(compose(context, {
      summaries: [{ ...timed.value, events: (): [] => [] }],
      parts: [declaration.merge === "part" && !placed.success
        ? { success: false, value: part, errors: placed.errors }
        : part],
      ...(declaration.family !== undefined && { family: declaration.family }),
      ...(yields !== undefined && { yields }),
      ...(decisive !== undefined && { decisive }),
      ...(binding !== undefined && {
        interrupts: prefix ? {} : placed.success || declaration.merge === "placement" ? binding.interrupts : undefined,
        balance: binding.balance,
      }),
    }), placed, timed);
    if (!placed.success && declaration.merge === "placement") return {
      ...result, success: false,
      errors: [...placed.errors, ...(result.success ? [] : result.errors)],
    };
    return result.success && declaration.offers === "source" && source.success
      ? { ...result, value: { ...result.value, offers: plan.offers } }
      : result;
  }
  if (declaration.type !== "fixed" || declaration.prefix !== "placed") return place;
  return (
    context: IAutoMovieMotionHumanActionContext,
    source: Parameters<typeof placeHumanActionResult>[0],
    binding?: IMotionPlacementBinding,
  ): ReturnType<typeof compose> => {
    if (source.success || source.value === null) return place(context, source, binding);
    const settled: ReturnType<typeof compose> = place(context, { success: true, value: source.value }, binding, true);
    return withContactWarnings({
      success: false,
      value: settled.value,
      errors: settled.success ? source.errors : [...source.errors, ...settled.errors],
    }, source, settled);
  };
}
