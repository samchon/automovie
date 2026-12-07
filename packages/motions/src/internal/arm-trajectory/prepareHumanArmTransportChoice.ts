import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionHumanArmPlannedChoice } from "../arm-pose-planning/motionHumanArmPlannedChoice";

/**
 * Prepare the first admitted chain at the planner's ordered choice. Each
 * span receives the previous span's prepared state at this same choice.
 * If every trial refuses, finish the preferred chain without the trial
 * screen, reusing the spans that already passed it. The chain has at least
 * one span, and each candidate binds its own goal readers. When its law
 * declares which span first depends on each family, a candidate can also
 * bind the preferred arm playback for the unchanged prefix of its chain.
 */
export function prepareHumanArmTransportChoice<
  Prepared extends object,
  Playback = never,
>(
  families: readonly IAutoMovieHumanLimbGoal.IFamily[],
  spans: number,
  bind: (values: readonly (readonly number[])[]) => PrepareSpan<Prepared, Playback>,
  firstSpanByFamily?: readonly number[],
): Prepared {
  let finishPreferred: (() => Prepared) | undefined;
  const preferredPlayback: Playback[] = [];
  let preferredRefusal: number | undefined;
  const reusable: number = Math.max(0, ...(firstSpanByFamily ?? []));
  const choice = motionHumanArmPlannedChoice(families, attempt);
  return choice.trial ?? finishPreferred!();

  function attempt(
    values: readonly (readonly number[])[],
    changedFamily?: number,
  ): Prepared | undefined {
    let prepare: PrepareSpan<Prepared, Playback> | undefined;
    let completed: number = 0;
    let previous: Prepared | undefined;
    const preferred: boolean = changedFamily === undefined;
    const changedSpan: number =
      changedFamily === undefined
        ? 0
        : (firstSpanByFamily?.[changedFamily] ?? 0);
    if (preferred) finishPreferred = () => complete(false);
    try {
      // A candidate still binds its own law. Once bound, a refused prefix
      // need not be solved again for a change entirely after that refusal.
      prepare = bind(values);
      if (preferredRefusal !== undefined && preferredRefusal < changedSpan)
        return undefined;
      return complete(true);
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      if (preferred && prepare !== undefined) preferredRefusal = completed;
      return undefined;
    }

    function complete(trial: boolean): Prepared {
      prepare ??= bind(values);
      for (; completed < spans; ++completed) {
        const span: number = completed;
        previous = prepare(
          span,
          previous,
          trial,
          span < changedSpan ? preferredPlayback[span] : undefined,
          preferred && trial && span < reusable
            ? (played: Playback): void => {
                preferredPlayback[span] = played;
              }
            : undefined,
        );
      }
      return previous!;
    }
  }
}

/** Prepare a span in order, using the displayed output of its predecessor. */
type PrepareSpan<Prepared, Playback> = (
  span: number,
  previous: Prepared | undefined,
  trial: boolean,
  replay?: Playback,
  remember?: (played: Playback) => void,
) => Prepared;
