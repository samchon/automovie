import { AutoMovieFilmSound } from "@automovie/film";
import type {
  AutoMovieViseme,
  IAutoMovieExpression,
  IAutoMovieProductionViseme,
} from "@automovie/interface";

import type { IHumanCapturePhrase } from "./IHumanCapturePhrase";
import { expressHumanCaptureSounds } from "./expressHumanCaptureSounds";

/**
 * Speak “He packed three fresh blue socks” in two seconds.
 *
 * The initial /h/ has no oral articulation. Each word receives a chunk of
 * the line, and the engine divides each chunk among its phonemes. One mouth
 * changes into the next around the instant that parts them.
 */
export function prepareHumanCapturePhrase(): IHumanCapturePhrase {
  const fps: number = 24;
  const frames: number = 2 * fps;
  const change: number = CHANGE_SECONDS * fps;
  const cues: IAutoMovieProductionViseme[] = AutoMovieFilmSound.phonemesToVisemes({
    chunks: [
      { phonemes: "hi", startSample: 0, endSample: 4 },
      { phonemes: "pækt", startSample: 4, endSample: 14 },
      { phonemes: "θɹi", startSample: 14, endSample: 21 },
      { phonemes: "fɹɛʃ", startSample: 21, endSample: 30 },
      { phonemes: "blu", startSample: 30, endSample: 38 },
      { phonemes: "sɔks", startSample: 38, endSample: frames },
    ],
  }).value;
  /** How much of a change around `instant` is done at `frame`. */
  function done(frame: number, instant: number): number {
    return Math.min(1, Math.max(0, (frame - instant) / change + 0.5));
  }
  return {
    fps,
    frames,
    at(frame: number): IAutoMovieExpression {
      const sounds: Partial<Record<AutoMovieViseme, number>> = {};
      for (const { viseme, startSample, endSample } of cues) {
        const share: number = done(frame, startSample) - done(frame, endSample);
        if (share > 0) sounds[viseme] = (sounds[viseme] ?? 0) + share;
      }
      return expressHumanCaptureSounds(sounds);
    },
  };
}

/** ESTIMATE: seconds in which one mouth changes into the next. */
const CHANGE_SECONDS: number = 0.08;
