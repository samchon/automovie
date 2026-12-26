/**
 * Upper bound on generated or expanded bars in one decoded score, in bars.
 *
 * Covers more than 55 hours of continuous 4/4 music at 120 BPM while bounding
 * allocation and iteration against adversarial delta times in MIDI files or
 * unbounded repeat counts in MusicXML files. When reached, bar generation or
 * repeat expansion stops and reports the truncation at the offending tick or
 * bar.
 */
export const MAX_SCORE_BARS: number = 100_000;
