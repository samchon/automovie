import type {
  AutoMovieBodySide,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieMotionContact,
  AutoMovieMotionSocial,
  AutoMovieMotionTouch,
} from "@automovie/motions";
import type { AutoMovieMotionClosing } from "@automovie/motions";

import { adult, MAN, WOMAN } from "./adult";
import { beside, facing, frame, moment, stood } from "./frame";
import { LAID } from "./grasps";
import { lives, passing, shows } from "./shows";
import type { IWears } from "./shows";
import { stage, START, UNSTATED } from "./stage";
import type { ISpot, IStaged } from "./stage";
import { ahead, stands, walks } from "./walks";

/** Metres along the walk: where Ben waits, where Ana stops, where both go. */
const WAIT: number = 2.4;
const MEET: number = WAIT - 0.42;
const LEAVE: number = 4.6;

/** Metres a second of two people who stroll and talk, and their steps. */
const STROLL: number = 0.9;
const STEPS: number = 5;

/** Seconds of each step with which Ana comes. Chosen: she walks up to him faster than both stroll on. */
const COMES: number = 0.55;

/**
 * Seconds in which the arms close, take hold and stay round each other.
 *
 * Chosen for two old friends: nobody hurries, and the embrace lasts for one breath.
 */
const EMBRACE = { arrives: 0.7, loads: 0.2, lasts: 2.2 } as const;

/** Ben goes round on small steps until he stands at Ana's right hand. */
const ROUND: readonly [ISpot, ISpot, ...ISpot[]] = [
  { x: 0, z: WAIT, facing: 180 },
  { x: -0.3, z: 2.35, facing: 225 },
  { x: -0.55, z: 2.1, facing: 250 },
  { x: -0.5, z: MEET, facing: 290 },
  { x: -0.5, z: MEET, facing: 330 },
  { x: -0.5, z: MEET, facing: 360 },
];

/**
 * A friend arrives, embraces the one who waits, whispers a word, and the two
 * walk on hand in hand.
 *
 * What both do together is one act that names a place on each of them. The next
 * act begins at a moment of the one before, so nobody computes a second. How
 * long each act takes is chosen for this scene.
 */
export function socialDuet(): IStaged {
  const strolls = (person: string, x: number, stands: string): IStatement =>
    walks({
      id: `${person}Strolls`,
      person,
      from: moment("hands/contact"),
      stood: moment(stands),
      places: ahead({ x, z: MEET, facing: 0 }, LEAVE, STEPS),
      seconds: (LEAVE - MEET) / STEPS / STROLL,
      first: "left",
      arms: null,
    });
  return stage({
    id: "socialDuet",
    people: [
      { human: adult("ana", WOMAN), at: { x: 0, z: 0, facing: 0 } },
      { human: adult("ben", MAN), at: { x: 0, z: WAIT, facing: 180 } },
    ],
    things: [],
    statements: [
      ...lives("ana", [1.7, 5.2, 9.1]),
      ...lives("ben", [0.9, 3.1, 8.2]),
      walks({
        id: "comes",
        person: "ana",
        from: START,
        until: moment("anaStrolls/begin"),
        places: ahead({ x: 0, z: 0, facing: 0 }, MEET, 4),
        seconds: COMES,
        first: "left",
        arms: { swings: 0.31 },
      }),
      stands("ben", moment("joins/begin")),
      AutoMovieMotionSocial.hug({
        id: "hugs",
        from: moment("comes/end"),
        // Of each pair of arms one lies higher and the other one lower.
        holds: [
          palmOn("ana", "right", "ben", "leftBack", 0.06),
          palmOn("ana", "left", "ben", "rightBack", -0.06),
          palmOn("ben", "right", "ana", "leftBack", 0.06),
          palmOn("ben", "left", "ana", "rightBack", -0.06),
        ],
        ...EMBRACE,
        stance: {
          ...UNSTATED,
          // Four centimetres stay between both chests.
          named: [
            {
              frame: frame("ana", "sternum"),
              in: frame("ben", "sternum"),
              place: { y: 0.04 },
              spread: { distance: 0.03, angle: 30 },
            },
          ],
        },
        pats: [],
        sways: null,
        returns: [
          goesHome("ana", "right"),
          goesHome("ana", "left"),
          goesHome("ben", "right"),
          goesHome("ben", "left"),
        ],
      }),
      // One whispered sentence, three centimetres off the ear.
      AutoMovieMotionTouch.touch({
        id: "whispers",
        from: moment("hugs/end"),
        ends: [
          {
            type: "misses",
            place: {
              end: frame("ana", "mouth"),
              target: facing(frame("ben", "leftEar", { y: 0.03 })),
              hold: {
                turnX: { type: "bounded", least: -45, most: 45 },
                turnZ: { type: "bounded", least: -45, most: 45 },
              },
              stance: UNSTATED,
            },
            shape: null,
            returns: {
              end: frame("ana", "head"),
              target: stood(frame("ana", "head"), moment("comes/end")),
              arrives: 0.6,
              stance: UNSTATED,
            },
          },
        ],
        arrives: 0.8,
        lasts: 1.4,
        stance: UNSTATED,
      }),
      // Ben lays his head over to listen.
      shows({
        id: "listens",
        person: "ben",
        from: moment("whispers/begin"),
        rows: passing({ "head.abduction": 8 }, [0.8, 1.4, 0.6]),
      }),
      walks({
        id: "joins",
        person: "ben",
        from: moment("whispers/end"),
        stood: START,
        until: moment("benStrolls/begin"),
        places: ROUND,
        seconds: 0.5,
        first: "left",
        arms: null,
      }),
      AutoMovieMotionContact.rest({
        id: "hands",
        from: moment("joins/end"),
        a: frame("ana", "rightPalm"),
        b: frame("ben", "leftPalm"),
        hold: LAID,
        arrives: 0.7,
        lasts: null,
        stance: UNSTATED,
      }),
      ...HOLDERS.map(([person, side]) =>
        shows({
          id: `${person}Closes`,
          person,
          from: moment("hands/begin"),
          rows: [
            { after: 0, wears: {} },
            { after: moment("hands/contact", 0.2), wears: curled(side) },
          ],
        }),
      ),
      strolls("ana", 0, "comes/end"),
      strolls("ben", -0.5, "joins/end"),
    ],
    end: moment("anaStrolls/end", 0.5),
  });
}

type IStatement = IAutoMovieStagingStatement;

/** Whose hands hold each other on the walk. */
const HOLDERS: readonly (readonly [string, AutoMovieBodySide])[] = [
  ["ana", "right"],
  ["ben", "left"],
];

/** A palm that lies on the back of the other one, some metres above the site. */
function palmOn(
  person: string,
  side: AutoMovieBodySide,
  partner: string,
  site: string,
  above: number,
): AutoMovieMotionClosing.IGrip {
  return {
    grip: {
      a: frame(person, `${side}Palm`),
      b: facing(beside(frame(partner, site), { z: above })),
      hold: LAID,
    },
    closes: null,
  };
}

/** A hand goes back to where it hung before the embrace. */
function goesHome(person: string, side: AutoMovieBodySide) {
  const palm = frame(person, `${side}Palm`);
  return {
    end: palm,
    target: stood(palm, moment("hugs/begin")),
    arrives: 0.6,
    stance: UNSTATED,
  };
}

/** Fingers that lie round the hand of the other one. */
function curled(side: AutoMovieBodySide): IWears {
  return Object.fromEntries(
    ["Index", "Middle", "Ring", "Little"].flatMap((digit) => [
      [`${side}${digit}Proximal.flexion`, 35],
      [`${side}${digit}Intermediate.flexion`, 40],
    ]),
  );
}
