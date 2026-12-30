import { AutoMovieFilmSound } from "@automovie/film";
import { AutoMovieHumanSounds } from "@automovie/human";
import type {
  AutoMovieViseme,
  IAutoMovieConstraintError,
  IAutoMovieInstantReference,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieResult,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionSignal } from "@automovie/motions";

/**
 * The mouth of a person follows the sounds of a recorded line.
 *
 * The jaw belongs to the line. The lips go along beside what the face shows
 * meanwhile, such as a smile. The mouth of each sound comes with the figure.
 *
 * The first sample is the moment `<line>Mouth/begin`, and the last sound ends at
 * `<line>Mouth/end`.
 */
export function speaks(input: ILine): IAutoMovieStagingGroup {
  const cue = prepareSpeech(input);
  const errors = cue.success ? [] : [...cue.errors];
  const refusal = cue.value === null ? errors.pop() : undefined;
  for (const { severity, path, reason, fix } of [
    ...errors,
    ...(cue.warnings ?? []),
  ])
    console.warn(`${input.line}: ${severity} ${path} ${reason} ${fix}`);
  // The gestures in dialogueShot need the mouth's actual moments.
  if (cue.value === null) throw new Error(refusal!.reason);
  return cue.value;
}

/** A shot timed independently of the mouth can keep its other acts when the cue is absent. */
export function prepareSpeech(
  { speaker, line, language, from, words }: ILine,
): IAutoMovieResult<IAutoMovieStagingGroup, IAutoMovieConstraintError, IAutoMovieStagingGroup | null> {
  const errors: IAutoMovieConstraintError[] = [];
  const warnings: IAutoMovieConstraintError[] = [];
  function absent(reason: string): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
    errors.push({
      domain: "constraint", kind: "coverage", severity: "error",
      path: "$input.words", value: words.length, expected: "A recorded line with timed sounds",
      reason, fix: "Supply the words and timed phonemes of the recording.",
    });
    return { success: false, value: null, errors, warnings };
  }
  const last = words.at(-1);
  if (last === undefined) return absent(`The line "${line}" has no words.`);
  const sounds = AutoMovieFilmSound.phonemesToVisemes({ chunks: words });
  const { join, timeline } = AutoMovieFilmSound.joinDialogueVisemes({
    line: {
      id: line,
      text: words.map(({ text }) => text).join(" "),
      language,
      speaker,
      startFrame: 0,
      endFrame: last.endSample,
    },
    bindings: [{ speaker, actor: speaker }],
    visemes: sounds.value,
    sourceSampleRate: SAMPLE_RATE,
    // The line keeps the clock of its samples.
    fps: SAMPLE_RATE,
  });
  // The mouth passes over a letter that is no sound, and over what overlaps.
  if (!sounds.success) errors.push(...sounds.errors);
  if (!join.success) errors.push(...join.errors);
  warnings.push(...(sounds.warnings ?? []), ...(join.warnings ?? []));
  if (timeline === null) return absent(`Nobody speaks the line "${line}".`);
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
    return absent(`The line "${line}" has no sounds.`);
  const value = AutoMovieMotionSignal.speak({
    id: `${line}Mouth`,
    from,
    body: speaker,
    shapes: AutoMovieHumanSounds,
    owns: [{ of: "jawOpen", value: 0 }],
    cues: [first, ...others],
    change: CHANGE,
    ramp: 0,
  });
  return errors.length === 0
    ? { success: true, value, warnings }
    : { success: false, value, errors, warnings };
}

/** Samples a second of the recordings, which the words count in. */
const SAMPLE_RATE: number = 24_000;

/** A recorded line: who speaks it, when it starts and how it sounds. */
export interface ILine {
  readonly speaker: string;

  /** Its id among the lines. */
  readonly line: string;

  /** Its language tag, such as `ko` or `en`. */
  readonly language: string;

  /** When the first sample is heard. */
  readonly from: IAutoMovieInstantReference;
  readonly words: readonly IWord[];
}

/** A word, its sounds in the phonetic alphabet and its samples in the line. */
export interface IWord extends IAutoMovieProductionPhonemeChunk {
  readonly text: string;
}

/** Seconds in which the mouth goes from one sound to the next, chosen by eye. */
const CHANGE: number = 0.1;
