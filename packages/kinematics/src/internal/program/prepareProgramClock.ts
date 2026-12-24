import type {
  AutoMovieMotionSampleSide,
  IAutoMovieMotionClockSample,
  IAutoMovieMotionPreparedClock,
  IAutoMovieMotionTimePlacement,
} from "@automovie/interface";

/** Retain the original local doubles rather than inverting rounded anchors. */
export function prepareProgramClock(
  cuts: readonly number[],
  { offset, scale }: IAutoMovieMotionTimePlacement,
): IAutoMovieMotionPreparedClock | null {
  if (!(scale > 0 &&
    Number.isFinite(1 / scale) &&
    cuts.length >= 2))
    return null;
  const local: number[] = [...cuts];
  const projected: number[] = local.map((value) => offset + scale * value);
  for (let i: number = 0; i < local.length; i++)
    if (!Number.isFinite(projected[i]) || (i > 0 &&
        (!(local[i]! >
          local[i -
          1]!) ||
          !(projected[i]! >
          projected[i -
          1]!)))) return null;
  const last: number = local.length - 1;
  const rate: number = 1 / scale;
  function sample(
    film: number,
    side: AutoMovieMotionSampleSide,
  ): IAutoMovieMotionClockSample {
    if (film < projected[0]!) return { time: local[0]!, rate: 0, side: "both" };
    if (film > projected[last]!)
      return { time: local[last]!, rate: 0, side: "both" };
    let low: number = 0;
    let high: number = last;
    while (low <= high) {
      const index: number = Math.floor((low + high) / 2);
      if (film < projected[index]!) high = index - 1;
      else if (film > projected[index]!) low = index + 1;
      else {
        const endpoint: boolean = index === 0 || index === last;
        const held: boolean = (index === 0 &&
          side === "before") ||
          (index === last &&
          side === "after");
        return {
          time: local[index]!,
          side: held ? "both" : side,
          rate: held ? 0 : endpoint && side === "both" ? undefined : rate,
        };
      }
    }
    const time: number = (film - offset) / scale;
    if (time <= local[high]!)
      return { time: local[high]!, rate, side: "after" };
    if (time >= local[low]!) return { time: local[low]!, rate, side: "before" };
    return { time, rate, side };
  }
  return {
    projected: Object.freeze(projected),
    time: (film) => sample(film, "both").time,
    read: (side) => (film) => sample(film, side),
  };
}
