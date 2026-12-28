import type {
  IAutoMovieDeclaration,
  IAutoMovieSequence,
  IAutoMovieShotRegion,
} from "@automovie/interface";
import {
  AutoMovieMotionAttention,
  AutoMovieMotionExpression,
  AutoMovieMotionFrame,
} from "@automovie/motions";

import { adult, MAN, WOMAN } from "./adult";
import { lives } from "./lives";
import { both, type IShown, passing, rest } from "./postures";
import { type ILine, speaks } from "./speaks";
import { stage, START } from "./stage";
import { stands } from "./walks";

const { moment, on } = AutoMovieMotionFrame;

/** Film frames a second. */
const RATE: number = 24;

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
  language: "en",
  from: { ...START, offset: 0.5 },
  words: [
    { text: "Shall", phonemes: "ʃæl", startSample: 0, endSample: 9_600 },
    { text: "we", phonemes: "wi", startSample: 9_600, endSample: 15_200 },
    { text: "go?", phonemes: "ɡoʊ", startSample: 15_200, endSample: 24_000 },
  ],
};
const ANSWER: ILine = {
  speaker: "ben",
  line: "answer",
  language: "en",
  // Ben thinks for a moment first.
  from: moment("askMouth/end", 0.4),
  words: [
    { text: "Yes,", phonemes: "jɛs", startSample: 0, endSample: 9_600 },
    { text: "let's.", phonemes: "lɛts", startSample: 12_000, endSample: 24_000 },
  ],
};

/** Seconds into the question at which "go" is at its middle, whose accent both people answer. */
const ACCENT: number = 0.817;

/** The second at which the shot ends. Chosen: it stays on the pair for 1.6 seconds after the answer. */
const CUT: number = 4.5;

/** Metres between the two people, and from them to the camera. */
const APART: number = 1.2;
const AWAY: number = 3.2;

/** The chin and both forearms rise with the question. */
const ASKING: IShown = {
  "head.flexion": -6,
  "neck.flexion": -3,
  "leftLowerArm.flexion": 30,
  "rightLowerArm.flexion": 35,
};

/** A short nod. */
const NOD: IShown ={ "head.flexion": 5, "neck.flexion": 3 };

/** Polite joy, which hardly reaches the eyes. */
const PLEASED: IShown = {
  ...both({ mouthSmile: 0.4, cheekSquint: 0.04 }),
  mouthClose: 0.3,
};

/**
 * Two people talk in one fixed side shot, as a film ready for the compiler.
 *
 * The mouths follow the sounds of the lines. Every gesture and face counts from a
 * moment of a line, so it moves with the line.
 */
export function dialogueShot(): IDialogue {
  const { declarations, staging } = stage({
    id: "dialogueStaging",
    people: [
      { human: adult("ana", WOMAN), at: { x: 0, z: 0, facing: 0 } },
      { human: adult("ben", MAN), at: { x: 0, z: APART, facing: 180 } },
    ],
    things: [],
    statements: [
      {
        type: "instant",
        id: "accent",
        bounds: [
          { after: moment("askMouth/begin"), least: ACCENT, most: ACCENT },
        ],
      },
      { type: "instant", id: "cut", at: { type: "second", second: CUT } },
      ...PAIR.flatMap(([person, partner, blinks]) => [
        stands(person, null),
        ...lives(person, blinks),
        AutoMovieMotionAttention.eyes({
          id: `${person}Looks`,
          body: person,
          from: START,
          toward: on(partner, "face"),
          arrives: 0.3,
          lasts: null,
        }),
      ]),
      speaks(ASK),
      speaks(ANSWER),
      AutoMovieMotionExpression.play({
        id: "asks",
        body: ASK.speaker,
        from: moment("accent", -0.3),
        pace: { type: "keyed" },
        keys: passing(ASKING, [0.3, 0.2, 0.4]),
      }),
      AutoMovieMotionExpression.play({
        id: "nods",
        body: ANSWER.speaker,
        from: moment("accent"),
        pace: { type: "keyed" },
        keys: [
          { when: 0, shows: rest(NOD) },
          { when: 0.15, shows: NOD },
          { when: 0.15, shows: rest(NOD) },
        ],
      }),
      AutoMovieMotionExpression.play({
        id: "pleases",
        body: ASK.speaker,
        from: moment("answerMouth/begin"),
        pace: { type: "keyed" },
        keys: passing(PLEASED, [0.3, 1.5, 0.5]),
      }),
    ],
    end: moment("cut"),
  });

  return {
    declarations,
    sequence: {
      type: "sequence",
      id: "dialogue",
      name: "Dialogue",
      rate: { numerator: RATE, denominator: 1 },
      entries: [
        {
          type: "play",
          id: "twoShot",
          playbackRate: 1,
          trim: null,
          transition: null,
          shot: {
            type: "shot",
            id: "twoShot",
            name: "Two shot",
            scene: {
              type: "scene",
              id: "dialogue",
              name: null,
              staging,
              environment: null,
            },
            source: {
              start: { type: "second", seconds: 0 },
              end: { type: "second", seconds: CUT },
            },
            subjects: [framed("ana"), framed("ben")],
            placement: {
              type: "fixed",
              // Beside the middle of the pair at chin height, turned to them.
              frame: {
                position: { x: AWAY, y: 1.45, z: APART / 2 },
                rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
              },
            },
            solve: { type: "track" },
            // A 35 mm lens on a full frame sensor, cropped to 16 by 9.
            lens: {
              focalLength: 35,
              sensorWidth: 36,
              sensorHeight: (36 * 9) / 16,
              shiftX: 0,
              shiftY: 0,
              near: 0.1,
              far: 100,
            },
            focus: { type: "distance", metres: AWAY },
            exposure: {
              aperture: 4,
              // A shutter open for half of each frame.
              shutter: 1 / (2 * RATE),
              iso: 400,
              circleOfConfusion: 0.03,
            },
            clearance: { type: "refuse", radius: 0.1 },
            lightSet: null,
          },
        },
      ],
    },
  };
}

/** The people of a film and the film. */
export interface IDialogue {
  readonly declarations: readonly IAutoMovieDeclaration[];
  readonly sequence: IAutoMovieSequence;
}

/** Who looks at whom, and the seconds at which they blink, about as often as people do who talk. */
const PAIR: readonly (readonly [string, string, readonly number[]])[] = [
  ["ana", "ben", [0.3, 1.8]],
  ["ben", "ana", [1.0, 3.3]],
];

/** The head of a person, which must stay inside the picture. */
function framed(person: string): IAutoMovieShotRegion {
  return {
    id: person,
    frames: [on(person, "head")],
    hard: { left: 0.05, right: 0.95, top: 0.03, bottom: 0.97 },
    dead: null,
  };
}
