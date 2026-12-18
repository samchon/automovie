import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

import type { IHumanKeyedSupportContact } from "../../locomotion/IHumanKeyedSupportContact";

/**
 * Publish a support's contact windows.
 *
 * A window carries one share of the weight, so a share borne over a part of the
 * support divides it into the spans before, under and after the load.
 *
 * @param contact The bound support.
 * @param end The action's length, seconds.
 */
export function splitSupportWindow(
  { window, load, start, end: close }: IHumanKeyedSupportContact,
  end: number,
): readonly IAutoMovieMotionHumanPreparedContact[] {
  if (load === undefined) return start < close ? [window] : [];
  return [
    { ...window, start: start / end, end: load.start / end },
    {
      ...window,
      start: load.start / end,
      end: load.end / end,
      load: load.share,
    },
    { ...window, start: load.end / end, end: close / end },
  ].filter((span): boolean => span.start < span.end);
}
