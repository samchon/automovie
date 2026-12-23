import { AutoMoviePerformanceBuilder } from "@automovie/compiler";
import { AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPlayChange,
  IAutoMovieMotionSpeechCue,
  IAutoMovieMotionSpeechPhrase,
  IAutoMovieMotionSpeechTrack,
  IAutoMovieProductionPhonemeChunk,
  IAutoMovieSequence,
  IAutoMovieShotRegion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanConversation,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFacial,
  AutoMovieMotionHumanGestureTemplates,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanSecondary,
} from "@automovie/motions";

import { adult, MAN, WOMAN } from "./adult";

/**
 * @todo The compiler has no build step that writes the position of a
 *   declaration. Once it has one, no example states a position.
 */
const location: IAutoMovieCompilerLocation = {
  file: "src/examples/dialogueShot.ts",
  line: 149,
  column: 1,
};

/** Film frames a second. */
const RATE: number = 24;

/** Samples a second of the recordings, which the words below count in. */
const SAMPLE_RATE: number = 24_000;

/** A recorded line: who speaks it, when it starts and how it sounds. */
interface ILine {
  readonly speaker: string;
  readonly line: string;

  /** Film second of the first sample. */
  readonly start: number;
  readonly words: readonly IWord[];

  /** The pitch at the end of each phrase. A pause between words ends one. */
  readonly endings: readonly IAutoMovieMotionSpeechPhrase["ending"][];
}

/** A word, its sounds in the phonetic alphabet and its samples in the line. */
interface IWord extends IAutoMovieProductionPhonemeChunk {
  readonly text: string;

  /** How strong its accent is, up to 1. None when absent. */
  readonly stress?: number;
}

/**
 * The two lines, written down in the form in which a speech generator or a
 * forced aligner reports a recording.
 *
 * No recording ships with this example. In a film, take the words, sounds and
 * samples from the receipt of the adopted recording, in any language.
 */
const ASK: ILine = {
  speaker: "ana",
  line: "ask",
  start: 0.5,
  words: [
    { text: "Shall", phonemes: "ʃæl", startSample: 0, endSample: 9_600 },
    { text: "we", phonemes: "wi", startSample: 9_600, endSample: 15_200 },
    {
      text: "go?",
      phonemes: "ɡoʊ",
      startSample: 15_200,
      endSample: 24_000,
      stress: 0.8,
    },
  ],
  endings: ["rising"],
};
const ANSWER: ILine = {
  speaker: "ben",
  line: "answer",
  // Ben thinks for a moment first.
  start: endOf(ASK) + 0.4,
  words: [
    { text: "Yes,", phonemes: "jɛs", startSample: 0, endSample: 9_600 },
    {
      text: "let's.",
      phonemes: "lɛts",
      startSample: 12_000,
      endSample: 24_000,
      stress: 0.7,
    },
  ],
  endings: ["level", "falling"],
};
const LINES: readonly ILine[] = [ASK, ANSWER];

/** The shot stays on the pair for a moment after the answer. */
const LENGTH: number = endOf(ANSWER) + 1.6;

/** Metres between the two people, and from them to the camera. */
const APART: number = 1.2;
const AWAY: number = 3.2;

/** Head, brows, breath and blinks led by the performer's own line. */
const TALKING: readonly IAutoMovieMotionHumanLayer.IInput[] = [
  AutoMovieMotionHumanSecondary.breath(),
  { type: "eyes", blinkRate: 18, fixationScan: "faceTriangle" },
  {
    type: "speechCadence",
    headScale: 4,
    browScale: 0.3,
    breathCoupling: true,
    pauseBlinks: 0.6,
  },
];

/** The accent on "go", which both people answer. */
const ACCENT: IAutoMovieMotionSpeechCue = {
  type: "speech",
  performer: ASK.speaker,
  line: ASK.line,
  anchor: "stress",
};

/** Both forearms rise with the question and sink with its chin. */
const OPENING: NonNullable<IAutoMovieMotionHumanPlayChange["posture"]> = {
  angles: { leftLowerArm: [30, 0, 0], rightLowerArm: [35, 0, 0] },
  start: "start",
  end: "end",
  rise: { start: "start", end: "strokeStart" },
  fall: { start: "retract", end: "end" },
};

/**
 * Two people talk in one fixed side shot, as a film ready for the compiler.
 *
 * The mouths follow the sounds of the lines. Every gesture and face waits for a
 * cue in a line, so it moves with the line.
 */
export function dialogueShot(): IAutoMovieSequence {
  const stage = new AutoMoviePerformanceBuilder({ id: "dialogue", location });
  stage.actor("ana", adult("ana", WOMAN), {
    facing: "ben",
    seed: "dialogue-ana",
    layers: TALKING,
    actions: AutoMovieMotionHumanChain.subject("ana", location)
      .play(AutoMovieMotionHumanEveryday.stand({ hold: LENGTH }))
      .over((track) =>
        track
          .play(
            AutoMovieMotionHumanChain.modify(
              AutoMovieMotionHumanGestureTemplates.chinLift({
                lift: { head: 6, neck: 3 },
                approach: 0.3,
                hold: 0.2,
                retract: 0.4,
              }),
              { posture: OPENING },
            ),
          )
          .sync(ACCENT, "strokeStart"),
      )
      .over((track) =>
        track
          .play(
            AutoMovieMotionHumanFacial.joy(
              AutoMovieMotionHumanFacial.JOY.polite,
            ),
          )
          .sync({
            type: "speech",
            performer: ANSWER.speaker,
            line: ANSWER.line,
            anchor: "start",
          }),
      ).actions,
  });
  stage.actor("ben", adult("ben", MAN), {
    at: { x: 0, y: 0, z: APART },
    facing: "ana",
    seed: "dialogue-ben",
    layers: TALKING,
    actions: AutoMovieMotionHumanChain.subject("ben", location)
      .play(AutoMovieMotionHumanEveryday.stand({ hold: LENGTH }))
      .over((track) =>
        track
          .play(
            AutoMovieMotionHumanGestureTemplates.nod(
              AutoMovieMotionHumanGestureTemplates.NODS.quickAcknowledge,
            ),
          )
          .sync(ACCENT),
      ).actions,
  });

  for (const line of LINES) stage.speech(speak(line));
  const turns = LINES.map((line) => ({
    speaker: line.speaker,
    start: line.start,
    end: endOf(line),
    anchor: line.line,
  }));
  for (const [subject, partner] of [
    ["ana", "ben"],
    ["ben", "ana"],
  ] as const)
    stage.gaze(
      AutoMovieMotionHumanConversation.gaze({
        subject,
        partner,
        habit: AutoMovieMotionHumanLook.CONVERSATION,
        turns,
      }),
    );

  return {
    type: "sequence",
    id: "dialogue",
    location,
    name: "Dialogue",
    rate: { numerator: RATE, denominator: 1 },
    entries: [
      {
        type: "play",
        id: "twoShot",
        location,
        playbackRate: 1,
        trim: null,
        transition: null,
        shot: {
          type: "shot",
          id: "twoShot",
          location,
          name: "Two shot",
          scene: {
            type: "scene",
            id: "dialogue",
            location,
            name: null,
            performance: stage.build(),
          },
          source: {
            start: { type: "second", seconds: 0, location },
            end: { type: "second", seconds: LENGTH, location },
          },
          subjects: [framed("ana"), framed("ben")],
          placement: {
            type: "fixed",
            location,
            // Beside the middle of the pair at chin height, turned to them.
            frame: {
              position: { x: AWAY, y: 1.45, z: APART / 2 },
              rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
            },
          },
          solve: { type: "track", location },
          // A 35 mm lens on a full frame sensor, cropped to 16 by 9.
          lens: {
            location,
            focalLength: 35,
            sensorWidth: 36,
            sensorHeight: (36 * 9) / 16,
            shiftX: 0,
            shiftY: 0,
            near: 0.1,
            far: 100,
          },
          focus: { type: "distance", location, metres: AWAY },
          exposure: {
            location,
            aperture: 4,
            // A shutter open for half of each frame.
            shutter: 1 / (2 * RATE),
            iso: 400,
            circleOfConfusion: 0.03,
          },
          clearance: { type: "refuse", radius: 0.1, location },
          lightSet: null,
        },
      },
    ],
  };
}

/** The film second at which the last sound of a line ends. */
function endOf({ start, words }: ILine): number {
  return start + words[words.length - 1]!.endSample / SAMPLE_RATE;
}

/** The mouth shapes, words and phrases of a line, from its sounds. */
function speak({
  speaker,
  line,
  start,
  words,
  endings,
}: ILine): IAutoMovieMotionSpeechTrack {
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

  const phrases: { startFrame: number; endFrame: number }[] = [];
  for (const { startSample, endSample } of words) {
    const last = phrases[phrases.length - 1];
    if (last?.endFrame === startSample) last.endFrame = endSample;
    else phrases.push({ startFrame: startSample, endFrame: endSample });
  }
  return {
    performer: speaker,
    line,
    start,
    fps: SAMPLE_RATE,
    ranges: timeline.ranges,
    words: words.map(({ text, startSample, endSample, stress }) => ({
      text,
      startFrame: startSample,
      endFrame: endSample,
      ...(stress === undefined
        ? {}
        : {
            // The middle of the word stands for the peak of its syllable.
            stress: { frame: (startSample + endSample) / 2, strength: stress },
          }),
    })),
    phrases: phrases.map((phrase, index) => ({
      ...phrase,
      ending: endings[index] ?? "level",
    })),
  };
}

/** The head of a person, which must stay inside the picture. */
function framed(performer: string): IAutoMovieShotRegion {
  return {
    id: performer,
    location,
    performer,
    joints: ["head"],
    hard: { location, left: 0.05, right: 0.95, top: 0.03, bottom: 0.97 },
    dead: null,
  };
}
