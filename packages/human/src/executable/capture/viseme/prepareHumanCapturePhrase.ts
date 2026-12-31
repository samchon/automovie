import { AutoMovieFilmSound } from "@automovie/film";
import type {
  AutoMovieViseme,
  IAutoMovieProductionViseme,
} from "@automovie/interface";

import type { IHumanCapturePhrase } from "./IHumanCapturePhrase";
import { expressHumanCaptureSounds } from "./expressHumanCaptureSounds";

/**
 * Play timed visemes on the diagnostic frame clock. By default the line is
 * “He packed three fresh blue socks” in two seconds.
 *
 * The initial /h/ has no oral articulation. Each word receives a chunk of
 * the line, and the engine divides each chunk among its phonemes. One mouth
 * changes into the next around the instant that parts them.
 *
 * @param line Ordered, nonoverlapping cues in frame units. A gap is silence.
 */
export function prepareHumanCapturePhrase(
  line?: {
    readonly fps: number;
    readonly frames: number;
    readonly cues: readonly IAutoMovieProductionViseme[];
  },
): IHumanCapturePhrase {
  const fps: number = line?.fps ?? 24;
  const frames: number = line?.frames ?? 2 * fps;
  const change: number = CHANGE_SECONDS * fps;
  const cues = line?.cues ?? AutoMovieFilmSound.phonemesToVisemes({
    chunks: [
      { phonemes: "hi", startSample: 0, endSample: 4 },
      { phonemes: "pækt", startSample: 4, endSample: 14 },
      { phonemes: "θɹi", startSample: 14, endSample: 21 },
      { phonemes: "fɹɛʃ", startSample: 21, endSample: 30 },
      { phonemes: "blu", startSample: 30, endSample: 38 },
      { phonemes: "sɔks", startSample: 38, endSample: frames },
    ],
  }).value;
  // The two half-ramps in any one cue must fit its duration. The
  // midpoint therefore always reaches the declared pose, even for a
  // consonant shorter than the nominal change. A gap is a hard cut.
  const spans = cues.map(({ viseme, startSample: start, endSample: end }) => ({
    viseme, start, end, left: 0, right: 0,
  }));
  for (let i = 1; i < spans.length; ++i) {
    const a = spans[i - 1]!;
    const b = spans[i]!;
    if (a.end !== b.start || a.viseme === "sil" || b.viseme === "sil") continue;
    const half = Math.min(change, a.end - a.start, b.end - b.start) / 2;
    a.right = half;
    b.left = half;
  }
  return {
    fps,
    frames,
    at(frame: number): Readonly<Record<string, number>> {
      if (!(frame >= 0 && frame < frames)) return {};
      let low = 0;
      let high = spans.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (spans[mid]!.end <= frame) low = mid + 1;
        else high = mid;
      }
      const cue = spans[low];
      if (!cue || frame < cue.start || cue.viseme === "sil") return {};
      if (frame < cue.start + cue.left)
        return mix(spans[low - 1]!.viseme, cue.viseme, (frame - cue.start) / (2 * cue.left) + 0.5);
      if (frame > cue.end - cue.right)
        return mix(cue.viseme, spans[low + 1]!.viseme, (frame - cue.end) / (2 * cue.right) + 0.5);
      return expressHumanCaptureSounds({ [cue.viseme]: 1 });
    },
  };

  function mix(
    before: AutoMovieViseme,
    after: AutoMovieViseme,
    share: number,
  ): Readonly<Record<string, number>> {
    if (before === after) return expressHumanCaptureSounds({ [before]: 1 });
    return expressHumanCaptureSounds({ [before]: 1 - share, [after]: share });
  }
}

/** ESTIMATE: seconds in which one mouth changes into the next. */
const CHANGE_SECONDS: number = 0.08;
