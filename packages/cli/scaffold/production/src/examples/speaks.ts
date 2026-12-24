import { AutoMovieFilmSound } from "@automovie/film";
import type {
  AutoMovieViseme,
  IAutoMovieCompilerLocation,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { both, shows } from "./shows";
import type { IRow, IWears } from "./shows";
import { START } from "./stage";

/**
 * The mouth of a person follows the sounds of a recorded line.
 *
 * @todo The rig of a person has channels of the face and none for the sounds of
 *   speech, so the table below names them. Once it has a weight for each sound,
 *   the rows name those weights and the table goes.
 */
export function speaks(
  { speaker, line, start, words }: ILine,
  location: IAutoMovieCompilerLocation,
): IAutoMovieStagingGroup {
  const { timeline } = AutoMovieFilmSound.joinDialogueVisemes({
    line: {
      id: line,
      text: words.map(({ text }) => text).join(" "),
      language: "en",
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
  // Each sound has its shape in its middle, and the mouth flows from one to the next.
  const marks = [
    { frame: 0, wears: MOUTHS.sil },
    ...timeline.ranges.map(({ startFrame, endFrame, viseme }) => ({
      frame: (startFrame + endFrame) / 2,
      wears: MOUTHS[viseme],
    })),
    { frame: words[words.length - 1]!.endSample, wears: MOUTHS.sil },
  ];
  const [first, ...others] = marks.map(
    ({ frame, wears }, index): IRow => ({
      after: (frame - (marks[index - 1]?.frame ?? 0)) / SAMPLE_RATE,
      wears,
    }),
  );
  return shows({
    id: `${line}Mouth`,
    person: speaker,
    location,
    from: { ...START, offset: start },
    rows: [first!, ...others],
  });
}

/** Samples a second of the recordings, which the words count in. */
export const SAMPLE_RATE: number = 24_000;

/** A recorded line: who speaks it, when it starts and how it sounds. */
export interface ILine {
  readonly speaker: string;

  /** Its id among the lines. */
  readonly line: string;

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
