import {
  AutoMovieArchetypePart,
  AutoMovieArchetypePhone,
} from "@automovie/archetypes";
import {
  AutoMovieMotionContact,
  AutoMovieMotionPosture,
  AutoMovieMotionReach,
} from "@automovie/motions";

import { adult, WOMAN } from "./adult";
import {
  beside,
  facing,
  frame,
  moment,
  rotated,
  stood,
  turned,
} from "./frame";
import { FIRM } from "./grasps";
import { both, type IWears, lives, looks, passing, shows } from "./shows";
import { type IStaged, stage, START, UNSTATED } from "./stage";
import { stands } from "./walks";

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
const SURPRISED: IWears = {
  ...both({ browOuterUp: 0.44, eyeWide: 0.4 }),
  browInnerUp: 0.44,
  jawOpen: 0.2,
};

/** The lids sink with the breath of a weary sigh. */
const WEARY: IWears = {
  ...both({ eyeBlink: 0.7 }),
  jawOpen: 0.1,
  "chest.flexion": 4,
  "head.flexion": 4,
};

/**
 * A person alone waits, reads a message, starts at it and sighs.
 *
 * Breath, blinks and unrest lie over every act and go on through all of them.
 */
export function livingBeat(): IStaged {
  const palm = frame("ana", "rightPalm");
  const inhaled: IWears = { "chest.flexion": -4 };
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
        a: beside(frame("phone", "grip"), { turn: 37 }),
        b: facing(beside(palm, { y: 0.004, z: 0.03 })),
        hold: FIRM,
        lead: 0,
        lasts: null,
        stance: UNSTATED,
      }),
      // Before the chest and a little to the right, the screen toward the face.
      AutoMovieMotionReach.bring({
        id: "reads",
        from: { ...START, offset: 2 },
        end: frame("phone", "face"),
        target: rotated(
          beside(stood(frame("ana", "chest"), START), {
            x: -0.02,
            y: -0.1,
            z: 0.3,
          }),
          UP_AND_BACK,
        ),
        hold: {
          turnX: { type: "bounded", least: -15, most: 15 },
          turnZ: { type: "bounded", least: -15, most: 15 },
        },
        arrives: READS.rise,
        stays: READS.stay,
        stance: UNSTATED,
      }),
      AutoMovieMotionReach.through({
        id: "sinks",
        from: moment("reads/end"),
        targets: [
          {
            end: palm,
            target: stood(palm, START),
            arrives: READS.sink,
            stance: UNSTATED,
          },
        ],
      }),
      shows({
        id: "bends",
        person: "ana",
        from: moment("reads/begin"),
        rows: passing({ "head.flexion": 18 }, [
          READS.rise,
          READS.stay,
          READS.sink,
        ]),
      }),
      ...looks({
        id: "readsWith",
        person: "ana",
        from: moment("reads/begin"),
        toward: frame("phone", "face"),
        arrives: READS.looks,
        lasts: moment("reads/end"),
      }),
      shows({
        id: "starts",
        person: "ana",
        from: moment("sinks/end"),
        rows: passing(SURPRISED, STARTS),
      }),
      shows({
        id: "sighs",
        person: "ana",
        from: moment("starts/end"),
        rows: [
          { after: 0, wears: {} },
          { after: SIGHS.inhales, wears: inhaled },
          { after: SIGHS.holds, wears: inhaled },
          { after: SIGHS.exhales, wears: WEARY },
          { after: SIGHS.recovers, wears: {} },
        ],
      }),
    ],
    end: moment("sighs/end", 0.3),
  });
}

/** A screen that stands upright before the reader and leans back by 25 degrees. */
const UP_AND_BACK = turned("x", -65);
