import type { IAutoMovieScore } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";

/**
 * Read what a tick of a Standard MIDI File is from the division of its header.
 *
 * With the top bit clear the division counts the ticks of a quarter note. With
 * it set the upper byte is the negative number of frames of a time code and the
 * lower one the ticks of a frame. The code 29 is 30 frames with dropped frame
 * numbers, whose frames last 1001/30000 s; the numbers drop, not the frames.
 * A code that is none of 24, 25, 29 and 30 counts as that many frames a second.
 *
 * @reference Standard MIDI Files 1.0 (RP-001), "Header Chunks", division;
 *   SMPTE ST 12-1, drop-frame time code
 * @throws {Error} On no ticks, since nothing then has a time.
 */
export function readMidiClock(
  division: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieScore["clock"] {
  const ticks: number = division & 0x8000 ? division & 0xff : division;
  if (ticks === 0)
    throw new Error("The division must give at least one tick.");
  if (ticks === division) return { type: "quarter", ticks };
  const code: number = 256 - (division >> 8);
  if (code === 29)
    return { type: "second", numerator: 30_000 * ticks, denominator: 1001 };
  if (code !== 24 && code !== 25 && code !== 30)
    findings.push({
      path: "MThd",
      reason: `The division names a time code of ${code} frames, and only 24, 25, 29 and 30 exist. It was read as ${code} frames a second.`,
    });
  return { type: "second", numerator: code * ticks, denominator: 1 };
}
