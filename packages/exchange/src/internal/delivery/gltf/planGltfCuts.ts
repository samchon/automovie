import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfTrack } from "./IGltfTrack";

/** Contribute one track to the shared boundary grid in diagnostic order. */
export function planGltfCuts(
  track: IGltfTrack,
  span: IAutoMovieExportClips.IClip,
  editorial: boolean,
  cuts: Set<number>,
  errors: IAutoMovieExportError[],
): void {
  const { times, interpolation } = track.channel;
  let last: number = 0;
  for (const time of times) {
    if (time <= span.start) {
      ++track.cursor;
      continue;
    }
    if (time >= span.end) break;
    last = check(time, last, interpolation);
    cuts.add(time);
  }
  // Only a proven hold can omit a rounded terminal STEP key. Its
  // occurrence still has an exact duration in the editorial manifest.
  if (!editorial || interpolation !== "STEP")
    check(span.end, last, interpolation);

  function check(time: number, last: number, law: string): number {
    const relative: number = time - span.start;
    const encoded: number = Math.fround(relative);
    if (!(encoded > last && Number.isFinite(encoded))
      || ((law === "STEP" || law === "CUBICSPLINE") && encoded !== relative))
      errors.push(exportError("interval", "clips", time, "Ordered representable seconds",
        "Encoding changes the required key order or time.", "Split the clip or change its origin."));
    return encoded;
  }
}
