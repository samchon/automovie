import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDialogueActivityRange } from "@automovie/interface";

/**
 * How strongly a line speaks in each frame, from zero to one.
 *
 * Each frame is compared with the loudness of its own line, so a quiet and a
 * loud recording of the same words move the mouth alike. The loudness is the
 * mean energy of the frames that pass the two gates of ITU-R BS.1770: 70 dB
 * below full scale, then 10 dB below the mean of the frames that passed first.
 * A line without such a frame does not speak.
 *
 * @param levels Linear root mean square level of each frame.
 * @param range The levels at which the mouth is closed and fully open.
 */
export function dialogueActivity(
  levels: ArrayLike<number>,
  range: IAutoMovieDialogueActivityRange = {},
): number[] {
  const { closedBelowDb = 27, openAboveDb = 3 }: IAutoMovieDialogueActivityRange = range;
  if (closedBelowDb + openAboveDb <= 0)
    throw new Error("A mouth must be closed at a lower level than it is fully open at.");
  const frames: number[] = Array.from(levels);
  function mean(gate: number): number {
    const passed: number[] = frames.filter((level): boolean => level > gate);
    return passed.length
      ? Math.sqrt(
          passed.reduce((sum, level): number => sum + level * level, 0) / passed.length,
        )
      : 0;
  }
  const first: number = mean(Math.sqrt(1e-7));
  if (first === 0) return frames.map((): number => 0);
  const loudness: number = mean(first * Math.sqrt(0.1));
  return frames.map((level): number => {
    if (level <= 0) return 0;
    const above: number =
      (20 * AutoMovieGeometryMath.log(level / loudness)) / Math.LN10;
    return Math.min(
      1,
      Math.max(0, (above + closedBelowDb) / (openAboveDb + closedBelowDb)),
    );
  });
}
