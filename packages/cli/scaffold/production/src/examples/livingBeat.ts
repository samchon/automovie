import {
  AutoMovieArchetypePart,
  AutoMovieArchetypePhone,
} from "@automovie/archetypes";
import {
  AUTO_MOVIE_MOTION_UNSTATED,
  AutoMovieMotionAttention,
  AutoMovieMotionContact,
  AutoMovieMotionExpression,
  AutoMovieMotionFrame,
  AutoMovieMotionPosture,
  AutoMovieMotionReach,
} from "@automovie/motions";

import { adult, WOMAN } from "./adult";
import { FIRM } from "./holds";
import { lives } from "./lives";
import { both, type IShown, passing, rest } from "./postures";
import { type IStaged, stage, START } from "./stage";
import { stands } from "./walks";

const { beside, facing, held, moment, on, turned } = AutoMovieMotionFrame;

/**
 * Seconds in which the phone comes up, stays to be read and goes down.
 *
 * Chosen for this scene: an easy move of the arm, and long enough for a message of one line.
 * The eyes are on the screen before the hand has stopped.
 */
const READS = { rise: 0.45, stay: 2, sink: 0.45, looks: 0.3 } as const;

/** Seconds in which the surprise comes, stays and goes. Chosen: it comes fastest and leaves slower. */
const STARTS = [0.15, 0.45, 0.35] as const;

/** Seconds of the sigh. Chosen: the breath goes out twice as long as it comes in. */
const SIGHS = { inhales: 0.8, holds: 0.15, exhales: 1.6, recovers: 0.6 } as const;

/** Mild surprise, a little less than a face can show. */
const SURPRISED: IShown = {
  ...both({ browOuterUp: 0.44, eyeWide: 0.4 }),
  browInnerUp: 0.44,
  jawOpen: 0.2,
};

/** The lids sink with the breath of a weary sigh. */
const WEARY: IShown = {
  ...both({ eyeBlink: 0.7 }),
  jawOpen: 0.1,
  "chest.flexion": 4,
  "head.flexion": 4,
};

/** The breath before it lifts the chest. What sinks later is still at rest. */
const INHALED: IShown = { ...rest(WEARY), "chest.flexion": -4 };

/**
 * A person alone waits, reads a message, starts at it and sighs.
 *
 * Breath, blinks and unrest lie over every act and go on through all of them.
 */
export function livingBeat(): IStaged {
  const palm = on("ana", "rightPalm");
  return stage({
    id: "livingBeat",
    people: [{ human: adult("ana", WOMAN), at: { x: 0, z: 0, facing: 0 } }],
    things: [
      {
        model: AutoMovieArchetypePart.model(
          "phone",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypePhone.part({ model: "iphone16" }),
          ),
        ),
        at: null,
        fixed: false,
      },
    ],
    statements: [
      stands("ana", null),
      ...lives("ana", [1.1, 3.2]),
      // Nobody stands quite still. The slow drift is small.
      AutoMovieMotionPosture.layOver({
        id: "drifts",
        from: START,
        on: [
          {
            type: "coordinate",
            coordinate: { body: "ana", of: "chest", axis: "abduction" },
            factor: 1,
          },
          {
            type: "coordinate",
            coordinate: { body: "ana", of: "head", axis: "twist" },
            factor: 3,
            delay: 0.4,
          },
        ],
        law: { type: "noise", seed: 1, frequency: 0.15, parts: 2 },
        ramp: 1,
        lasts: null,
      }),
      // The hand leads the phone, whose back lies on the root of the fingers. Chosen: it lies
      // aslant across them, as a phone does that the thumb is to reach.
      AutoMovieMotionContact.hold({
        id: "holds",
        from: START,
        a: beside(on("phone", "grip"), {}, turned("y", 37)),
        b: facing(beside(palm, { y: 0.004, z: 0.03 })),
        hold: FIRM,
        lead: 0,
        lasts: null,
        stance: AUTO_MOVIE_MOTION_UNSTATED,
      }),
      // Before the chest and a little to the right, the screen toward the face.
      AutoMovieMotionReach.bring({
        id: "reads",
        from: { ...START, offset: 2 },
        end: on("phone", "face"),
        target: beside(
          held(on("ana", "chest"), START),
          { x: -0.02, y: -0.1, z: 0.3 },
          // A screen that stands upright before the reader and leans back by 25 degrees.
          turned("x", -65),
        ),
        hold: {
          turnX: { type: "bounded", least: -15, most: 15 },
          turnZ: { type: "bounded", least: -15, most: 15 },
        },
        arrives: READS.rise,
        stays: READS.stay,
        stance: AUTO_MOVIE_MOTION_UNSTATED,
      }),
      AutoMovieMotionReach.through({
        id: "sinks",
        from: moment("reads/end"),
        targets: [
          {
            end: palm,
            target: held(palm, START),
            arrives: READS.sink,
            stance: AUTO_MOVIE_MOTION_UNSTATED,
          },
        ],
      }),
      AutoMovieMotionExpression.play({
        id: "bends",
        body: "ana",
        from: moment("reads/begin"),
        pace: { type: "keyed" },
        keys: passing({ "head.flexion": 18 }, [
          READS.rise,
          READS.stay,
          READS.sink,
        ]),
      }),
      AutoMovieMotionAttention.eyes({
        id: "readsWith",
        body: "ana",
        from: moment("reads/begin"),
        toward: on("phone", "face"),
        arrives: READS.looks,
        lasts: moment("reads/end"),
      }),
      AutoMovieMotionExpression.play({
        id: "starts",
        body: "ana",
        from: moment("sinks/end"),
        pace: { type: "keyed" },
        keys: passing(SURPRISED, STARTS),
      }),
      AutoMovieMotionExpression.play({
        id: "sighs",
        body: "ana",
        from: moment("starts/end"),
        pace: { type: "keyed" },
        keys: [
          { when: 0, shows: rest(WEARY) },
          { when: SIGHS.inhales, shows: INHALED },
          { when: SIGHS.holds, shows: INHALED },
          { when: SIGHS.exhales, shows: WEARY },
          { when: SIGHS.recovers, shows: rest(WEARY) },
        ],
      }),
    ],
    end: moment("sighs/end", 0.3),
  });
}
