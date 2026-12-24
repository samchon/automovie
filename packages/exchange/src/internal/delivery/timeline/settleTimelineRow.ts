import type {
  IAutoMovieCompilerFilm,
  IAutoMovieTransition,
} from "@automovie/interface";

/**
 * Lay one delivered row behind the one before it.
 *
 * The first row starts at zero and no row starts before its predecessor does, since a
 * clip lasts until the next one starts. Its live frames start where the ones before them end, so
 * a clip of the delivered film shows the same picture as the film. A number that is not
 * finite takes the nearest value of the row, a speed that is not positive becomes one and
 * a blend without a length becomes a cut. A sound row comes back with its own values.
 */
export function settleTimelineRow(
  row: IAutoMovieCompilerFilm.ICutEntry,
  before: IAutoMovieCompilerFilm.ICutEntry | undefined,
): IAutoMovieCompilerFilm.ICutEntry {
  const start: number = before === undefined
    ? 0
    : later(row.start, before.start);
  const end: number = later(row.end, start);
  const next: number = before?.liveFrames[1] ?? 0;
  const live: number = row.liveFrames[1];
  const span: Pick<IAutoMovieCompilerFilm.ICutEntry, "start" | "end" | "activeStart" | "activeEnd" | "liveFrames"> = {
    start,
    end,
    activeStart: row.activeStart > -Infinity
      ? Math.min(start, row.activeStart)
      : start,
    activeEnd: later(row.activeEnd, end),
    liveFrames: [next, Number.isSafeInteger(live) ? Math.max(next, live) : next],
  };
  if (row.type === "gap") return { ...row, ...span };
  const { playbackRate, central, transition } = row.play;
  return {
    ...row,
    ...span,
    play: {
      ...row.play,
      playbackRate: playbackRate > 0 && playbackRate < Infinity
        ? playbackRate
        : 1,
      central: Math.abs(central.start) < Infinity
        ? central
        : { ...central, start: 0 },
      transition: transition !== null && blends(transition) ? transition : null,
    },
  };

  function later(value: number, least: number): number {
    return value < Infinity ? Math.max(least, value) : least;
  }

  function blends(
    { inOffset, outOffset }: Omit<IAutoMovieTransition, "location">,
  ): boolean {
    return inOffset >= 0 &&
      outOffset >= 0 &&
      inOffset + outOffset > 0 &&
      inOffset + outOffset < Infinity;
  }
}
