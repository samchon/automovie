import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
  IAutoMovieSequence,
  IAutoMovieShotRegion,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { adult, MAN, WOMAN } from "./adult";
import { frame, moment } from "./frame";
import { both, lives, looks, passing, shows } from "./shows";
import type { IWears } from "./shows";
import { endOf, SAMPLE_RATE, speaks } from "./speaks";
import type { ILine } from "./speaks";
import { stage, START } from "./stage";
import { stands } from "./walks";

/**
 * @todo The compiler has no build step that writes the position of a
 *   declaration. Once it has one, no example states a position.
 */
const location: IAutoMovieCompilerLocation = {
  file: "src/examples/dialogueShot.ts",
  line: 97,
  column: 1,
};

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
  start: 0.5,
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
  start: endOf(ASK) + 0.4,
  words: [
    { text: "Yes,", phonemes: "jɛs", startSample: 0, endSample: 9_600 },
    { text: "let's.", phonemes: "lɛts", startSample: 12_000, endSample: 24_000 },
  ],
};

/** Moments of the lines by which the acts below are timed. */
const CUES = {
  // The middle of "go", whose accent both people answer.
  accent: ASK.start + 19_600 / SAMPLE_RATE,
  answer: ANSWER.start,
  // The shot stays on the pair for a moment after the answer.
  cut: endOf(ANSWER) + 1.6,
} as const;

/** Metres between the two people, and from them to the camera. */
const APART: number = 1.2;
const AWAY: number = 3.2;

/** The chin and both forearms rise with the question. */
const ASKING: IWears = {
  "head.flexion": -6,
  "neck.flexion": -3,
  "leftLowerArm.flexion": 30,
  "rightLowerArm.flexion": 35,
};

/** A short nod. */
const NOD: IWears = { "head.flexion": 5, "neck.flexion": 3 };

/** Polite joy, which hardly reaches the eyes. */
const PLEASED: IWears = {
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
    location,
    people: [
      { human: adult("ana", WOMAN), at: { x: 0, z: 0, facing: 0 } },
      { human: adult("ben", MAN), at: { x: 0, z: APART, facing: 180 } },
    ],
    things: [],
    statements: [
      ...Object.entries(CUES).map(
        ([id, second]): IAutoMovieStagingStatement => ({
          type: "instant",
          id,
          location,
          at: { type: "second", second },
        }),
      ),
      ...PAIR.flatMap(([person, partner, blinks]) => [
        stands(person, location, null),
        ...lives(person, location, blinks),
        ...looks({
          id: `${person}Looks`,
          person,
          location,
          from: START,
          toward: frame(partner, "face"),
          arrives: 0.3,
          lasts: null,
        }),
      ]),
      speaks(ASK, location),
      speaks(ANSWER, location),
      shows({
        id: "asks",
        person: ASK.speaker,
        location,
        from: moment("accent", -0.3),
        rows: passing(ASKING, [0.3, 0.2, 0.4]),
      }),
      shows({
        id: "nods",
        person: ANSWER.speaker,
        location,
        from: moment("accent"),
        rows: [
          { after: 0, wears: {} },
          { after: 0.15, wears: NOD },
          { after: 0.15, wears: {} },
        ],
      }),
      shows({
        id: "pleases",
        person: ASK.speaker,
        location,
        from: moment("answer"),
        rows: passing(PLEASED, [0.3, 1.5, 0.5]),
      }),
    ],
    end: moment("cut"),
  });

  return {
    declarations,
    sequence: {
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
              staging,
              environment: null,
            },
            source: {
              start: { type: "second", seconds: 0, location },
              end: { type: "second", seconds: CUES.cut, location },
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
    },
  };
}

/** The people of a film and the film. */
export interface IDialogue {
  readonly declarations: readonly IAutoMovieDeclaration[];
  readonly sequence: IAutoMovieSequence;
}

/** Who looks at whom, and the seconds at which they blink. */
const PAIR: readonly (readonly [string, string, readonly number[]])[] = [
  ["ana", "ben", [0.3, 1.8]],
  ["ben", "ana", [1.0, 3.3]],
];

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
