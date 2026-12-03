import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionHumanArmPlannedChoice } from "./motionHumanArmPlannedChoice";

/*
 * Prepare the first admitted chain at the planner's ordered choice. Each
 * span receives the previous span's prepared state at this same choice.
 * If every trial refuses, finish the preferred chain without the trial
 * screen, reusing the spans that already passed it. The chain has at least
 * one span, and each candidate binds its own goal readers.
 */
export function prepareHumanArmTransportChoice<Prepared extends object>(
  families: readonly IAutoMovieHumanLimbGoal.IFamily[],
  spans: number,
  bind: (values: readonly (readonly number[])[]) => PrepareSpan<Prepared>,
): Prepared {
  let finishPreferred: (() => Prepared) | undefined;
  const choice = motionHumanArmPlannedChoice(families, attempt);
  return choice.trial ?? finishPreferred!();

  function attempt(values: readonly (readonly number[])[]): Prepared | undefined {
    let prepare: PrepareSpan<Prepared> | undefined;
    let completed: number = 0;
    let previous: Prepared | undefined;
    // The search reads the preferred values first. Keep only that attempt's
    // continuation for the unscreened fallback.
    finishPreferred ??= () => complete(false);
    try {
      return complete(true);
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      return undefined;
    }

    function complete(trial: boolean): Prepared {
      prepare ??= bind(values);
      for (; completed < spans; ++completed)
        previous = prepare(completed, previous, trial);
      return previous!;
    }
  }
}

/* Prepare a span in order, using the displayed output of its predecessor. */
type PrepareSpan<Prepared> = (
  span: number,
  previous: Prepared | undefined,
  trial: boolean,
) => Prepared;
