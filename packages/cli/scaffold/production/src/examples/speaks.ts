import { AutoMovieFilmSound } from "@automovie/film";
import { AutoMovieHumanSounds } from "@automovie/human";
import type {
  AutoMovieViseme,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionSignal } from "@automovie/motions";

import { START } from "./stage";

/**
 * The mouth of a person follows the sounds of a recorded line.
 *
 * The jaw belongs to the line. The lips go along beside what the face shows
 * meanwhile, such as a smile. The mouth of each sound comes with the figure.
 */
export function speaks(
  { speaker, line, language, start, words }: ILine,
): IAutoMovieStagingGroup {
  const sounds = AutoMovieFilmSound.phonemesToVisemes({ chunks: words });
  const { join, timeline } = AutoMovieFilmSound.joinDialogueVisemes({
    line: {
      id: line,
      text: words.map(({ text }) => text).join(" "),
      language,
      speaker,
      startFrame: 0,
      endFrame: words[words.length - 1]!.endSample,
    },
    bindings: [{ speaker, actor: speaker }],
    visemes: sounds.value,
    sourceSampleRate: SAMPLE_RATE,
    // The line keeps the clock of its samples.
    fps: SAMPLE_RATE,
  });
  // The mouth passes over a letter that is no sound, and over what overlaps.
  for (const { reason, fix } of [
    ...(sounds.success ? [] : sounds.errors),
    ...(join.warnings ?? []),
  ])
    console.warn(`${line}: ${reason} ${fix}`);
  if (timeline === null) throw new Error(`Nobody speaks the line "${line}".`);
  const [first, ...others] = timeline.ranges.map(
    ({
      startFrame,
      endFrame,
      viseme,
    }): AutoMovieMotionSignal.ISpeak.ICue<AutoMovieViseme> => ({
      shape: viseme,
      begin: startFrame / SAMPLE_RATE,
      end: endFrame / SAMPLE_RATE,
    }),
  );
  if (first === undefined)
    throw new Error(`The line "${line}" has no sounds.`);
  return AutoMovieMotionSignal.speak({
    id: `${line}Mouth`,
    from: { ...START, offset: start },
    body: speaker,
    shapes: AutoMovieHumanSounds,
    owns: [{ of: "jawOpen", value: 0 }],
    cues: [first, ...others],
    change: CHANGE,
  });
}

/** Samples a second of the recordings, which the words count in. */
export const SAMPLE_RATE: number = 24_000;

/** A recorded line: who speaks it, when it starts and how it sounds. */
export interface ILine {
  readonly speaker: string;

  /** Its id among the lines. */
  readonly line: string;

  /** Its language tag, such as `ko` or `en`. */
  readonly language: string;

  /** Second of the staging of the first sample. */
  readonly start: number;
  readonly words: readonly IWord[];
}

/** A word, its sounds in the phonetic alphabet and its samples in the line. */
export interface IWord extends IAutoMovieProductionPhonemeChunk {
  readonly text: string;
}

/** The second at which the last sound of a line ends. */
export function endOf({ start, words }: ILine): number {
  return start + words[words.length - 1]!.endSample / SAMPLE_RATE;
}

/** Seconds in which the mouth goes from one sound to the next, chosen by eye. */
const CHANGE: number = 0.1;
