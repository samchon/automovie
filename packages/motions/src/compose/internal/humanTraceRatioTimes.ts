import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Place authored trace beats on the action clock. */
export function humanTraceRatioTimes(
  ratios: readonly number[],
  count: number,
  start: number,
  end: number,
  stroke: string,
): readonly number[] {
  if (
    ratios.length !== count ||
    ratios[0] !== 0 ||
    ratios[ratios.length - 1] !== 1 ||
    ratios.some((ratio: number, i: number): boolean => i > 0 && !(ratio > ratios[i - 1]!))
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "ratios",
      value: ratios,
      reason: `${stroke} needs one increasing ratio per point, from 0 to 1`,
      fix: "give the relative beat times of every point, including both ends",
    });
  return humanTraceRatioTimes.admit(
    ratios.map((ratio: number): number => start + (end - start) * ratio),
    end,
  );
}

export namespace humanTraceRatioTimes {
  /** Keep the authored closing second and admit distinct key seconds. */
  export function admit(times: number[], end: number): readonly number[] {
    times[times.length - 1] = end;
    if (
      !(end < Infinity) ||
      times.some((time: number, i: number): boolean => i > 0 && !(time > times[i - 1]!))
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "end",
        value: end,
        reason: "the stroke has no distinct finite seconds for each point",
        fix: "give the stroke a longer positive window or separate its points in time",
      });
    return times;
  }
}
