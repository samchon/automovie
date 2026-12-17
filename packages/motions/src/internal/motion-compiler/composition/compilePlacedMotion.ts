import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import type { IHumanPlanOver } from "../../action-preparation/IHumanPlanOver";
import { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { readHumanActionPlan } from "../../action-preparation/readHumanActionPlan";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareAuthoredHumanPhaseSequenceResult } from "../../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import type { IFixedMotionPlacement } from "./IFixedMotionPlacement";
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
  type Source = Parameters<typeof placeHumanActionResult>[0];
  type Placed = ReturnType<typeof readHumanActionPlan>;
  type Result = ReturnType<typeof compose>;
  type Publish = (
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    placed: Placed,
    binding?: IMotionPlacementBinding,
    prefix?: boolean,
  ) => Result;
  const declaration: IMotionPlacement = { ...placement };
  const publish: Publish = declaration.type === "summary"
    ? summary
    : fixed(declaration);
  const independent: boolean = declaration.type === "fixed" &&
    declaration.prefix === "placed";
  return (
    context: IAutoMovieMotionHumanActionContext,
    source: Source,
    binding?: IMotionPlacementBinding,
  ): Result => {
    const plan: Source["value"] = source.value;
    const refusal: Extract<Source, { success: false }> | undefined = source.success
      ? undefined
      : source;
    if (plan === null) {
      // Only a refusal can omit the plan. Spreading the source would demand it again.
      const { errors, warnings }: NonNullable<typeof refusal> = refusal!;
      return {
        success: false,
        value: null,
        errors,
        ...(warnings !== undefined && { warnings }),
      };
    }
    // An independent prefix settles on its own. Its source refusal belongs
    // before all findings, even when the placed clock is refused.
    const placed: Placed = refusal === undefined || independent
      ? readHumanActionPlan(plan, context)
      : placeHumanActionResult(
          { success: false, value: plan, errors: refusal.errors },
          context,
        );
    const settled: Result = publish(
      context,
      plan,
      placed,
      binding,
      independent && refusal !== undefined,
    );
    if (refusal === undefined || !independent) {
      const warnings: Source["warnings"] = source.warnings;
      return warnings === undefined
        ? settled
        : withContactWarnings(settled, { warnings });
    }
    return withContactWarnings(
      {
        success: false,
        value: settled.value,
        errors: settled.success
          ? refusal.errors
          : [...refusal.errors, ...settled.errors],
      },
      source,
      settled,
    );
  };

  function silent(): [] {
    return [];
  }

  function summary(
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    placed: Placed,
    binding?: IMotionPlacementBinding,
  ): Result {
    if (placed.value === null) return noHumanMotionValue(placed);
    const motion: typeof placed.value = placed.value;
    const projection: IMotionPlacementProjection | undefined = binding?.project?.(
      context,
      plan,
      motion,
    );
    const hands: typeof motion.hands = projection?.hands;
    const part: ReturnType<typeof prepareHumanPlan> = prepareHumanPlan(
      hands === undefined ? motion : { ...motion, hands },
      projection?.over,
    );
    return compose(context, {
      summaries: [{ end: motion.end, events: silent }],
      parts: [{ ...placed, value: part }],
      interrupts: placed.success ? binding?.interrupts : undefined,
      family: binding?.family,
      yields: binding?.yields,
      decisive: placed.success
        ? (projection?.decisive ?? binding?.decisive)
        : undefined,
    });
  }

  function fixed(declaration: IFixedMotionPlacement): Publish {
    const mergePart: boolean = declaration.merge === "part";
    const sourceYields: boolean = declaration.yields === "source";
    const sourceOffers: boolean = declaration.offers === "source";
    return (
      context: IAutoMovieMotionHumanActionContext,
      plan: IAutoMovieMotionHumanActionPlan,
      placed: Placed,
      binding?: IMotionPlacementBinding,
      prefix: boolean = false,
    ): Result => {
      if (placed.value === null) return noHumanMotionValue(placed);
      const motion: typeof placed.value = placed.value;
      const timed: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<string>> =
        prepareAuthoredHumanPhaseSequenceResult<string>(context, {
          phases: [
            {
              name: declaration.phase,
              length: motion.end,
              fixed: true,
              event: false,
            },
          ],
        });
      if (!timed.success) {
        const errors: typeof timed.errors = placed.success
          ? timed.errors
          : [...placed.errors, ...timed.errors];
        return withContactWarnings({ ...timed, errors }, placed);
      }
      const over: IHumanPlanOver | undefined = declaration.overlay?.(
        context,
        plan,
        motion.end,
      );
      const yields: typeof plan.yields = sourceYields
        ? (plan.yields ?? binding?.yields)
        : undefined;
      const event: IAutoMovieMotionEvent | undefined = placed.success && !prefix
        ? binding?.event
        : undefined;
      const part: ReturnType<typeof prepareHumanPlan> = prepareHumanPlan(
        event === undefined
          ? motion
          : {
              ...motion,
              events: [...motion.events, { name: event.name, time: event.time }],
            },
        over,
      );
      const decisive: string | undefined = declaration.decisive === "none" || (!placed.success && mergePart)
        ? undefined
        : declaration.decisive === "contact"
          ? plan.contact
          : motion.decisive;
      const composed: Result = compose(context, {
        summaries: [{ end: timed.value.end, uses: timed.value.uses, events: silent }],
        parts: [mergePart && !placed.success
          ? { success: false, value: part, errors: placed.errors }
          : part],
        ...(declaration.family !== undefined && { family: declaration.family }),
        ...(yields !== undefined && { yields }),
        ...(decisive !== undefined && { decisive }),
        ...(binding !== undefined && {
          interrupts: prefix ? {} : placed.success || !mergePart ? binding.interrupts : undefined,
          balance: binding.balance,
        }),
      });
      const result: Result = placed.warnings === undefined && timed.warnings === undefined
        ? composed
        : withContactWarnings(composed, placed, timed);
      if (!placed.success && !mergePart) return {
        ...result, success: false,
        errors: [...placed.errors, ...(result.success ? [] : result.errors)],
      };
      return sourceOffers && !prefix && placed.success && result.success
        ? { ...result, value: { ...result.value, offers: plan.offers } }
        : result;
    };
  }
}
