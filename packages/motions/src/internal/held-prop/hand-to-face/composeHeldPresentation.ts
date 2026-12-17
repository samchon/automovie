import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { mapPreparedHumanPlan } from "../../action-preparation/mapPreparedHumanPlan";
import type { readPreparedHumanPlan } from "../../action-preparation/readPreparedHumanPlan";
import { composeMotionHumanAction } from "../../phase-clock/composeMotionHumanAction";
import type { planHumanHeldSupport } from "../planHumanHeldSupport";
import { retryablePresentation } from "./retryablePresentation";

/**
 * Fit the support against this roll's admitted lead. Reuse a fixed playback
 * only within this attempt. A coupled refusal gets one full solve on the
 * same roll, carrying the common warnings and discarding the rejected trial's.
 */
export function composeHeldPresentation(
  props: Parameters<typeof composeMotionHumanAction>[0],
  first: AutoMovieHumanSide,
  warnings: IAutoMovieMotionError[],
  support: (
    lead: IAutoMovieMotionHumanActionPlan,
  ) => ReturnType<typeof planHumanHeldSupport>,
  finish: (
    primitives: IAutoMovieMotionHumanPrimitive[],
    warnings: IAutoMovieMotionError[],
  ) => ReturnType<typeof readPreparedHumanPlan>,
): ReturnType<typeof readPreparedHumanPlan> {
  const { primitives, clock } = props;
  const arms: IAutoMovieMotionHumanPrimitive.IArmPlan[] = primitives.flatMap(
    ({ armPlan }) => armPlan === undefined ? [] : [armPlan],
  );
  const arm: IAutoMovieMotionHumanPrimitive.IArmPlan | undefined =
    arms.length === 1 ? arms[0] : undefined;
  const fixed: boolean =
    arm?.stage !== undefined &&
    arm.carry.side === first &&
    arm.carry.span?.start === 0 &&
    arm.carry.span.end === clock.end &&
    arm.carry.tracked !== true &&
    arm.carry.attitude === undefined;
  let bound: readonly IAutoMovieMotionHumanPrimitive[] | undefined;
  const leading: ReturnType<typeof composeMotionHumanAction> = composeMotionHumanAction(
    props,
    fixed
      ? (writers): void => {
          bound = writers;
        }
      : undefined,
  );
  warnings.push(...(leading.warnings ?? []));
  if (!leading.success)
    return warnings.length === 0 ? leading : { ...leading, warnings };
  const supported: ReturnType<typeof planHumanHeldSupport> = support(
    leading.value,
  );
  warnings.push(...(supported.warnings ?? []));
  if (!supported.success) return {
    ...supported,
    value: preview(leading.value),
    ...(warnings.length === 0 ? {} : { warnings }),
  };
  if (bound !== undefined) {
    const retained: ReturnType<typeof readPreparedHumanPlan> = finish(
      [...bound, ...supported.value],
      [...warnings],
    );
    if (retained.success || !retryablePresentation(retained.errors))
      return retained;
  }
  return finish([...primitives, ...supported.value], warnings);
}

/** The deferred lead places its original plan, so strip its events again after placement. */
function preview(
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const { contact: _contact, prepare, ...lead } = plan;
  return {
    ...lead,
    events: [],
    ...(prepare === undefined ? {} : { prepare: () => mapPreparedHumanPlan(plan, preview) }),
  };
}
