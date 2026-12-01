import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionManner,
} from "@automovie/interface";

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
  const named: string[] = Array.from(clock.instants.map((i: IAutoMovieMotionClockInstant): string => i.name)).filter(
(item: string, index: number, list: readonly string[]): boolean => list.indexOf(item) === index,
);
  const holds: readonly string[] =
    spans.holds ??
    ["ready", "strokeEnd"].filter((name: string): boolean => named.includes(name));
  const fixed: readonly string[] = spans.fixed ?? [];
  for (const name of [...holds, ...fixed]) clock.at(name);
  if (modifiers.tempo === 1 && modifiers.hold === 1) return clock;
  return motionClockStretch(clock, (opening: string): number =>
    fixed.includes(opening)
      ? 1
      : holds.includes(opening)
        ? modifiers.hold
        : modifiers.tempo,
  );
}
