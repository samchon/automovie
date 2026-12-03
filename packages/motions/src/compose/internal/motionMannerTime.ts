import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionManner,
} from "@automovie/interface";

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

  // Each span's factor in time order, a fixed span before a hold.
  const factors: number[] = [
    modifiers.tempo,
    ...clock.instants.map((): number => modifiers.tempo),
  ];
  function state(names: readonly string[], factor: number): void {
    for (const name of names) {
      const span: number =
        name === MOTION_CLOCK_START
          ? 0
          : 1 +
            clock.instants.findIndex(
              (i: IAutoMovieMotionClockInstant): boolean => i.name === name,
            );
      if (span > 0 || name === MOTION_CLOCK_START) factors[span] = factor;
    }
  }
  state(spans.holds ?? ["ready", "strokeEnd"], modifiers.hold);
  state(fixed, 1);
  return motionClockStretch(clock, factors);
}
