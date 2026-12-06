import type { IAutoMovieDisplayRows } from "@automovie/interface";

/**
 * The second an instant's rows hold, `(f + offsets[s]) / rate + start`: a
 * frame's second from its index and rate, as OpenTimelineIO's `RationalTime`
 * reads it, placed at the clock's start. The live read of the same instant
 * takes this same number.
 *
 * @param rows The performer's clock.
 * @param frame The frame index `f`.
 * @param sample The sub-sample index `s`.
 * @returns The instant's second.
 */
export function displayRowInstant(
  rows: Pick<IAutoMovieDisplayRows, "rate" | "start" | "offsets">,
  frame: number,
  sample: number,
): number {
  return (frame + rows.offsets[sample]!) / rows.rate + rows.start;
}
