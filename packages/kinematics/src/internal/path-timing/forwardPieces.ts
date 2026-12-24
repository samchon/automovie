import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import { evenPieces } from "./evenPieces";

/**
 * A course that has any duration between any two speeds and never runs back.
 *
 * It asks for no limit and no pace, so it can be drawn where none of them can be kept. Its
 * ramps are the longest ones that leave at least half of the way to the speed between them.
 *
 * @param duration Seconds, above 0.
 */
export function forwardPieces(
  stretch: ITimingStretch,
  duration: number,
): Pick<ITimingPieces, "times" | "coefficients"> {
  const { from, to, start, end }: ITimingStretch = stretch;
  const speeds: number = start + end;
  return evenPieces(
    stretch,
    speeds > 0 ? Math.min(duration / 2, (to - from) / speeds) : duration / 2,
    duration,
  );
}
