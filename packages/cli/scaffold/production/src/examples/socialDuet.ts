import type {
  AutoMovieBodySide,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AUTO_MOVIE_MOTION_UNSTATED,
  type AutoMovieMotionClosing,
  AutoMovieMotionContact,
  AutoMovieMotionExpression,
  AutoMovieMotionFrame,
  AutoMovieMotionGrappling,
  AutoMovieMotionTouch,
} from "@automovie/motions";

import { adult, MAN, WOMAN } from "./adult";
import { LAID } from "./holds";
import { lives } from "./lives";
import { type IShown, passing, rest } from "./postures";
import { type IStaged, stage, START } from "./stage";
import { type IWalk, stands, walks } from "./walks";

const { beside, facing, held, moment, on } = AutoMovieMotionFrame;

/** Metres along the walk at which Ben waits, and that stay between them when Ana stops before him. */
const WAIT: number = 2.4;
const BETWEEN: number = 0.42;

/**
 * Where Ana's feet land as she comes, and the seconds of each step. The last landing is
 * `BETWEEN` short of Ben. Chosen: she walks up to him faster than both stroll on.
 */
const COMES = {
  places: [{ z: 0.495 }, { z: 0.99 }, { z: 1.485 }, { z: 1.98 }],
  seconds: 0.55,
} as const;

/**
 * Where the feet of both land as they stroll on, and the seconds of each step. Chosen: two
 * people who talk go 0.9 metres a second.
 */
const STROLLS = {
  places: [{ z: 0.524 }, { z: 1.048 }, { z: 1.572 }, { z: 2.096 }, { z: 2.62 }],
  seconds: 0.582,
} as const;

/**
 * Seconds in which the arms close, take hold and stay round each other.
 *
 * Chosen for two old friends: nobody hurries, and the embrace lasts for one breath.
 */
const EMBRACE = { arrives: 0.7, loads: 0.2, lasts: 2.2 } as const;

/**
 * Ben goes round on small steps until he stands at Ana's right hand: metres to
 * his left and ahead of where he waits, and degrees to the left.
 */
const ROUND: IWalk["places"] = [
  { x: 0.3, z: 0.05, turn: 45 },
  { x: 0.55, z: 0.3, turn: 70 },
  { x: 0.5, z: BETWEEN, turn: 110 },
  { x: 0.5, z: BETWEEN, turn: 150 },
  { x: 0.5, z: BETWEEN, turn: 180 },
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
  const strolls = (person: string, stands: string): IStatement =>
    walks({
      id: `${person}Strolls`,
      person,
      from: moment("hands/contact"),
      stood: moment(stands),
      ...STROLLS,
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
        ...COMES,
        first: "left",
        arms: { swings: 0.31 },
      }),
      stands("ben", moment("joins/begin")),
      AutoMovieMotionGrappling.hold({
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
          ...AUTO_MOVIE_MOTION_UNSTATED,
          // Four centimetres stay between both chests.
          named: [
            {
              frame: on("ana", "sternum"),
              in: on("ben", "sternum"),
              place: { y: 0.04 },
              spread: { distance: 0.03, angle: 30 },
            },
          ],
        },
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
              end: on("ana", "mouth"),
              target: facing(beside(on("ben", "leftEar"), { y: 0.03 })),
              hold: {
                turnX: { type: "bounded", least: -45, most: 45 },
                turnZ: { type: "bounded", least: -45, most: 45 },
              },
              stance: AUTO_MOVIE_MOTION_UNSTATED,
            },
            shape: null,
            returns: {
              end: on("ana", "head"),
              target: held(on("ana", "head"), moment("comes/end")),
              arrives: 0.6,
              stance: AUTO_MOVIE_MOTION_UNSTATED,
            },
          },
        ],
        arrives: 0.8,
        lasts: 1.4,
        stance: AUTO_MOVIE_MOTION_UNSTATED,
      }),
      // Ben lays his head over to listen.
      AutoMovieMotionExpression.play({
        id: "listens",
        body: "ben",
        from: moment("whispers/begin"),
        pace: { type: "keyed" },
        keys: passing({ "head.abduction": 8 }, [0.8, 1.4, 0.6]),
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
        a: on("ana", "rightPalm"),
        b: on("ben", "leftPalm"),
        hold: LAID,
        arrives: 0.7,
        lasts: null,
        stance: AUTO_MOVIE_MOTION_UNSTATED,
      }),
      ...HOLDERS.map(([person, side]) =>
        AutoMovieMotionExpression.play({
          id: `${person}Closes`,
          body: person,
          from: moment("hands/begin"),
          pace: { type: "keyed" },
          keys: [
            { when: 0, shows: rest(curled(side)) },
            { when: moment("hands/contact", 0.2), shows: curled(side) },
          ],
        }),
      ),
      strolls("ana", "comes/end"),
      strolls("ben", "joins/end"),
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
      a: on(person, `${side}Palm`),
      b: facing(beside(on(partner, site), { z: above })),
      hold: LAID,
    },
    closes: null,
  };
}

/** A hand goes back to where it hung before the embrace. */
function goesHome(person: string, side: AutoMovieBodySide) {
  const palm = on(person, `${side}Palm`);
  return {
    end: palm,
    target: held(palm, moment("hugs/begin")),
    arrives: 0.6,
    stance: AUTO_MOVIE_MOTION_UNSTATED,
  };
}

/** Fingers that lie round the hand of the other one. */
function curled(side: AutoMovieBodySide): IShown {
  return Object.fromEntries(
    ["Index", "Middle", "Ring", "Little"].flatMap((digit) => [
      [`${side}${digit}Proximal.flexion`, 35],
      [`${side}${digit}Intermediate.flexion`, 40],
    ]),
  );
}
