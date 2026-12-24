import { AutoMovieFilmSound } from "@automovie/film";
import type {
  AutoMovieViseme,
  IAutoMovieCompilerLocation,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionSignal } from "@automovie/motions";

import { both } from "./shows";
import type { IWears } from "./shows";
import { START } from "./stage";

/**
 * The mouth of a person follows the sounds of a recorded line.
 *
 * The jaw belongs to the line. The lips go along beside what the face shows
 * meanwhile, such as a smile.
 *
 * @todo The table of mouths below is chosen by eye. It goes once the figure
 *   gives its own shape for each sound.
 */
export function speaks(
  { speaker, line, language, start, words }: ILine,
  location: IAutoMovieCompilerLocation,
): IAutoMovieStagingGroup {
  const { timeline } = AutoMovieFilmSound.joinDialogueVisemes({
    line: {
      id: line,
      text: words.map(({ text }) => text).join(" "),
      language,
      speaker,
      startFrame: 0,
      endFrame: words[words.length - 1]!.endSample,
    },
    bindings: [{ speaker, actor: speaker }],
    visemes: AutoMovieFilmSound.phonemesToVisemes({ chunks: words }),
    sourceSampleRate: SAMPLE_RATE,
    // The line keeps the clock of its samples.
    fps: SAMPLE_RATE,
  });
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
    location,
    from: { ...START, offset: start },
    body: speaker,
    shapes: SHAPES,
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

/** How the mouth stands in each sound of an easy talk, chosen by eye. */
const MOUTHS: Readonly<Record<AutoMovieViseme, IWears>> = {
  sil: {},
  PP: both({ mouthPress: 0.4 }),
  FF: { ...both({ mouthUpperUp: 0.2 }), mouthRollLower: 0.5, jawOpen: 0.05 },
  TH: { jawOpen: 0.12, tongueOut: 0.2 },
  DD: { jawOpen: 0.1 },
  kk: { jawOpen: 0.15 },
  CH: { mouthFunnel: 0.5, jawOpen: 0.08 },
  SS: { ...both({ mouthStretch: 0.2 }), jawOpen: 0.04 },
  nn: { jawOpen: 0.12 },
  RR: { mouthFunnel: 0.25, jawOpen: 0.1 },
  aa: { jawOpen: 0.4 },
  E: { ...both({ mouthStretch: 0.15 }), jawOpen: 0.25 },
  I: { ...both({ mouthStretch: 0.25 }), jawOpen: 0.14 },
  O: { mouthFunnel: 0.45, jawOpen: 0.25 },
  U: { mouthPucker: 0.6, jawOpen: 0.08 },
};

/** The same as changes of the channels of a rig. */
const SHAPES = Object.fromEntries(
  Object.entries(MOUTHS).map(([viseme, wears]) => [
    viseme,
    Object.entries(wears).map(([of, value]) => ({ of, value })),
  ]),
) as Record<AutoMovieViseme, AutoMovieMotionSignal.ISpeak.IChange[]>;

/** Seconds in which the mouth goes from one sound to the next, chosen by eye. */
const CHANGE: number = 0.1;
