import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { prepareMotionMannerSpanFactor } from "../../internal/phase-clock/prepareMotionMannerSpanFactor";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";
import { motionClockStretch } from "./motionClockStretch";

/*
 * A clock performed in a manner: the holds stretched by the hold factor, the
 * fixed spans left as they are and every other span stretched by the tempo.
 * Parameter clock: The action's clock at its natural timing.
 * Parameter modifiers: The manner's modifiers.
 * Parameter spans: The holds and the fixed spans, by the instants that open them.
 * Returns: The clock, with the same instant names.
 * On a named instant the clock lacks.
 */
export function motionMannerTime(
  clock: IAutoMovieMotionClock,
  modifiers: Pick<IAutoMovieMotionManner.IModifiers, "tempo" | "hold">,
  spans: IAutoMovieMotionManner.ISpans = {},
): IAutoMovieMotionClock {
  const fixed: readonly string[] = spans.fixed ?? [];
  for (const name of [...(spans.holds ?? []), ...fixed]) clock.time(name);
  if (modifiers.tempo === 1 && modifiers.hold === 1) return clock;

  const factor: (opening: string) => number = prepareMotionMannerSpanFactor(
    modifiers,
    spans,
  );
  return motionClockStretch(clock, [
    factor(MOTION_CLOCK_START),
    ...clock.instants.map(({ name }): number => factor(name)),
  ]);
}
