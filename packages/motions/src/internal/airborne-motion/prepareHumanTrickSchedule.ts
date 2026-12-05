import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanTrick,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanTrickSchedule, IHumanTrickFigureAt } from "./humanTrickSchedule";

/**
 * Schedule the transfers and holds of a trick ride.
 *
 * Cue each figure at the end of its transfer and require the last figure to
 * return to the seat.
 */
export function prepareHumanTrickSchedule(
  figures: readonly IAutoMovieMotionHumanTrick.IFigure[],
): IHumanTrickSchedule {
  if (figures.length === 0 || figures[figures.length - 1]!.kind !== "seat")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "figures",
      value: figures.map(
        (f: IAutoMovieMotionHumanTrick.IFigure): string => f.kind,
      ),
      feasible: null,
      reason:
        "trick riding holds at least one figure and ends back in the seat",
      fix: "end on a seat figure",
    });
  figures.forEach(
    (figure: IAutoMovieMotionHumanTrick.IFigure, i: number): void => {
      AutoMovieMotionHumanRefusal.Bound.above(`figures.${i}.transfer`, figure.transfer, 0, "s");
      AutoMovieMotionHumanRefusal.Bound.least(`figures.${i}.seconds`, figure.hold, 0, "s");
      if (figure.kind === "pickup" && figure.object === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `figures.${i}.object`,
          value: undefined,
          feasible: null,
          reason: "a pickup takes a prop from the ground, and none is named",
          fix: "name the prop the pickup takes",
        });
    },
  );
  const starts: number[] = [];
  let clock: number = 0;
  for (const figure of figures) {
    starts.push(clock);
    clock += figure.transfer + figure.hold;
  }
  const duration: number = clock;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      figures.length,
      (i: number): number => starts[i]!,
    );
  return {
    starts,
    duration,
    events: figures.map(
      (
        figure: IAutoMovieMotionHumanTrick.IFigure,
        i: number,
      ): IAutoMovieMotionEvent => ({
        name: `${figure.kind}:${i}`,
        time: (starts[i]! + figure.transfer),
      }),
    ),
    at: (t: number): IHumanTrickFigureAt => {
      // The last figure that has begun, the first before any has.
      const index: number = Math.max(0, firstAfter(t) - 1);
      return {
        index,
        ratio: share(
          Math.min(1, (t - starts[index]!) / figures[index]!.transfer),
        ),
      };
    },
  };
}
