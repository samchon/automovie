/** Decibels below the loudness of the line at which the mouth is closed. */
const CLOSED_BELOW: number = 27;

/** Decibels above the loudness of the line at which the mouth is fully open. */
const OPEN_ABOVE: number = 3;

/**
 * How strongly a line speaks in each frame, from zero to one.
 *
 * Each frame is compared with the loudness of its own line, so a quiet and a
 * loud recording of the same words move the mouth alike. The loudness is the
 * mean energy of the frames that pass the two gates of ITU-R BS.1770: 70 dB
 * below full scale, then 10 dB below the mean of the frames that passed first.
 * A line without such a frame does not speak.
 *
 * @todo A speaker declares no range in decibels. Once a binding from this
 * signal to the channels of the speaking body carries one, it replaces the
 * two constants.
 *
 * @param levels Linear root mean square level of each frame.
 */
export function dialogueActivity(levels: ArrayLike<number>): number[] {
  const frames: number[] = Array.from(levels);
  function mean(gate: number): number {
    const passed: number[] = frames.filter((level): boolean => level > gate);
    return passed.length ? Math.sqrt(passed.reduce((sum, level): number => sum + level * level, 0) / passed.length) : 0;
  }
  const first: number = mean(Math.sqrt(1e-7));
  if (first === 0) return frames.map((): number => 0);
  const loudness: number = mean(first * Math.sqrt(0.1));
  return frames.map((level): number => {
    if (level <= 0) return 0;
    const above: number = 20 * Math.log10(level / loudness);
    return Math.min(1, Math.max(0, (above + CLOSED_BELOW) / (OPEN_ABOVE + CLOSED_BELOW)));
  });
}
