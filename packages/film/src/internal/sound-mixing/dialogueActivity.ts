import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDialogueActivityRange } from "@automovie/interface";

/**
 * Default decibel floor below gated line loudness where mouth activity reaches
 * 0 (`27 dB`), paired with {@link DEFAULT_OPEN_ABOVE_DB} (`3 dB`) to span the
 * 30 dB speech dynamic range of ANSI/ASA S3.5-1997 (SII) across any normalized
 * speech recording level.
 */
const DEFAULT_CLOSED_BELOW_DB: number = 27;

/**
 * Default decibel ceiling above gated line loudness where mouth activity
 * reaches 1 (`3 dB`), completing the 30 dB speech dynamic range of ANSI/ASA
 * S3.5-1997 (SII).
 */
const DEFAULT_OPEN_ABOVE_DB: number = 3;

/**
 * Absolute silence-gate mean-square power (`1e-7`, unit: full-scale amplitude
 * squared = `-70 dBFS`), matching the first gate of ITU-R BS.1770-5 for
 * normalized `[-1, 1]` PCM. When no frame exceeds it, every frame returns `0`.
 */
const ABSOLUTE_GATE_POWER: number = 1e-7;

/**
 * Relative gate power ratio (`0.1`, dimensionless = `-10 dB`), matching the
 * second gate of ITU-R BS.1770-5.
 */
const RELATIVE_GATE_POWER_RATIO: number = 0.1;

/**
 * How strongly a line speaks in each frame, from zero to one.
 *
 * Each frame is compared with the loudness of its own line, so a quiet and a
 * loud recording of the same words move the mouth alike. The loudness is the
 * mean energy of the frames that pass the two gates of ITU-R BS.1770: 70 dB
 * below full scale, then 10 dB below the mean of the frames that passed first.
 * A line without such a frame does not speak.
 *
 * @reference [ITU-R BS.1770-5](https://www.itu.int/rec/R-REC-BS.1770):
 *   two-stage loudness gating (`-70 dBFS` absolute and `-10 dB` relative)
 * @reference [ANSI/ASA S3.5-1997 (SII)](https://webstore.ansi.org/standards/asa/ansiasas31997r2020):
 *   30 dB speech dynamic range (`-27 dB` to `+3 dB` around gated speech RMS)
 * @param levels Linear root mean square level of each frame.
 * @param range The levels at which the mouth is closed and fully open.
 */
export function dialogueActivity(
  levels: ArrayLike<number>,
  range: IAutoMovieDialogueActivityRange = {},
): number[] {
  const {
    closedBelowDb = DEFAULT_CLOSED_BELOW_DB,
    openAboveDb = DEFAULT_OPEN_ABOVE_DB,
  }: IAutoMovieDialogueActivityRange = range;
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
  const first: number = mean(Math.sqrt(ABSOLUTE_GATE_POWER));
  if (first === 0) return frames.map((): number => 0);
  const loudness: number = mean(first * Math.sqrt(RELATIVE_GATE_POWER_RATIO));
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
