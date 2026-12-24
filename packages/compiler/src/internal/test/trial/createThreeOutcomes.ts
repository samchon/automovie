import type {
  IAutoMovieBodySet,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingInterval,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atEdge } from "./atEdge";
import { atMoment } from "./atMoment";
import { createPersonRig } from "./createPersonRig";
import { goalOnTilt } from "./goalOnTilt";
import { goalOnValue } from "./goalOnValue";
import { meetAt } from "./meetAt";
import { momentAt } from "./momentAt";
import { offsetFrom } from "./offsetFrom";
import { onBody } from "./onBody";
import { placeBody } from "./placeBody";
import { placeGround } from "./placeGround";
import { PUNCH_SECONDS } from "./PUNCH_SECONDS";
import { PUNCH_WAYS } from "./PUNCH_WAYS";
import { punchWith } from "./punchWith";
import { spanOf } from "./spanOf";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { TRIAL_SIDES } from "./TRIAL_SIDES";
import type { TrialOutcome } from "./TrialOutcome";
import { turnBy } from "./turnBy";

/** Seconds from what was met to the end of the answer to it. */
const ANSWER: number = 0.8;

function partsOf(body: string, ...parts: readonly string[]): IAutoMovieBodySet {
  return { bodies: [body], only: parts.map((part) => ({ body, part })), carried: false };
}

function touching(a: IAutoMovieBodySet, b: IAutoMovieBodySet): IAutoMovieStagingPredicate {
  return { type: "within", measure: { type: "clearance", a, b }, within: { most: 0 } };
}

/**
 * A straight punch of the rear hand at the chin of a person who holds a hand before it.
 *
 * The three groups that answer it are the same in every variation. Which one happens
 * follows from what the fist touches first, and no list for a miss is written apart. The
 * fist aims at where the chin would be if nothing led it, so an evasion does not lead
 * the fist.
 *
 * @param stature Metres, of both people.
 * @param variation What the two things that vary shall lead to: the guard is lowered in
 *   all but `blocked`, and the head leans aside in `missed`.
 */
export function createThreeOutcomes(stature: number, variation: TrialOutcome): IAutoMovieStaging {
  const h: number = stature;
  const mass: number = 22.9 * h ** 2;
  const floor: IAutoMovieFrameReference = onBody("ground", "floor");
  // The right shoulder of `a` is straight before the chin of `b`, and the tip of the fist reaches it at `contact`.
  const under: IAutoMovieFrameOffset = offsetFrom(floor, { x: -0.129 * h, y: 0, z: 0.419 * h }, turnBy("y", 180));
  const chin = onBody("b", "chin");
  const chinAlone: IAutoMovieFrameReference = { type: "base", frame: chin };
  const tip: IAutoMovieFrameOffset = offsetFrom(onBody("a", "rightHand"), { x: 0, y: -0.108 * h, z: 0 }, turnBy("z", 180));
  const [fist, guard, head] = [partsOf("a", "rightHand"), partsOf("b", "leftForearm", "leftHand"), partsOf("b", "head")];
  const answering: IAutoMovieStagingInterval = spanOf(atMoment("met"), atMoment("met", ANSWER));

  const foothold = (x: number, z: number): IAutoMovieFrameOffset => offsetFrom(floor, { x: x * h, y: 0, z: z * h });
  const [front, rear, caught] = [foothold(0.06, 0.2), foothold(-0.06, -0.15), foothold(-0.06, 0.25)];
  const strikerStands = (id: string, during: IAutoMovieStagingInterval): readonly IAutoMovieStagingRelation[] => [
    meetAt(`${id}Front`, during, front, onBody("a", "leftToes")), meetAt(`${id}Rear`, during, rear, onBody("a", "rightToes")),
  ];
  const otherStands = (id: string, during: IAutoMovieStagingInterval, back: number = 0, sides: readonly string[] = ["left", "right"]): readonly IAutoMovieStagingRelation[] =>
    TRIAL_SIDES.filter(({ side }) => sides.includes(side)).flatMap(({ side, sign }) => ([["Heel", -0.038], ["Toes", 0.07296]] as const).map(([part, z]) =>
      meetAt(`${id}${side}${part}`, during, offsetFrom(under, { x: sign * 0.0955 * h, y: 0, z: (z - back) * h }), onBody("b", `${side}${part}`))));

  const place = (id: string, when: IAutoMovieStagingGoal["when"], frame: IAutoMovieFrameReference, from: IAutoMovieFrameReference, shift: Partial<IAutoMovieVector3>, rank?: number): IAutoMovieStagingGoal => ({
    type: "goal", id, location: TRIAL_LOCATION, when, ...(rank === undefined ? {} : { rank }),
    aim: {
      type: "frame", in: from, frame,
      hold: {
        x: shift.x === undefined ? { type: "open" } : { type: "held", value: shift.x },
        y: shift.y === undefined ? { type: "open" } : { type: "held", value: shift.y },
        z: shift.z === undefined ? { type: "open" } : { type: "held", value: shift.z },
        turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" },
      },
    },
  });
  // In the axes of the floor under `b`. The chin lies 0.816 of the stature high and 0.046 before the hips.
  const hand: IAutoMovieVector3 = { x: 0, y: 0.816 * h - (variation === "blocked" ? 0 : 0.2), z: 0.046 * h + 0.15 };
  const guards = (id: string, when: IAutoMovieStagingGoal["when"], back: number = 0): readonly IAutoMovieStagingGoal[] => [
    place(`${id}Place`, when, onBody("b", "leftPalm"), under, { ...hand, z: hand.z - back }, 100),
    goalOnTilt(`${id}Upright`, when, onBody("b", "leftHand"), { x: 0, y: -1, z: 0 }, { least: 0, most: 50 }),
  ];
  const moment = (at: IAutoMovieInstantReference): IAutoMovieStagingGoal["when"] => ({ type: "moment", at });
  const returns: readonly IAutoMovieStagingGoal[] = PUNCH_WAYS.map(({ of, axis, start }) =>
    goalOnValue({ id: `returns-${of}-${axis}`, at: atMoment("met", 0.4), body: "a", of, axis, value: start, spread: 5 }));

  const blocked: readonly IAutoMovieStagingStatement[] = [
    ...strikerStands("answers", answering), ...otherStands("answers", answering), ...returns,
    ...guards("gives", moment(atMoment("met", 0.1)), 0.06), ...guards("recovers", moment(atMoment("met", 0.5))),
  ];
  const landed: readonly IAutoMovieStagingStatement[] = [
    ...strikerStands("answers", answering), ...returns, ...guards("keeps", answering),
    place("gives", moment(atMoment("met", 0.1)), chin, { type: "held", frame: chin, at: atMoment("met") }, { y: -0.04 }),
    place("recovers", moment(atMoment("met", 0.6)), chin, chinAlone, { x: 0 }),
    ...otherStands("answers", answering, 0, ["left"]),
    ...otherStands("before", spanOf(atMoment("met"), atMoment("met", 0.2)), 0, ["right"]),
    ...otherStands("after", spanOf(atMoment("met", 0.55), atMoment("met", ANSWER)), 0.15, ["right"]),
  ];
  const missed: readonly IAutoMovieStagingStatement[] = [
    ...returns, ...guards("keeps", answering), ...otherStands("answers", answering),
    place("straightens", moment(atMoment("met", 0.6)), chin, chinAlone, { x: 0 }),
    meetAt("answersFront", answering, front, onBody("a", "leftToes")),
    meetAt("beforeRear", spanOf(atMoment("met"), atMoment("met", 0.15)), rear, onBody("a", "rightToes")),
    meetAt("afterRear", spanOf(atMoment("met", 0.5), atMoment("met", ANSWER)), caught, onBody("a", "rightToes")),
  ];
  return {
    ...TRIAL_SETTING, id: `three-outcomes-${variation}`, end: atMoment("again"),
    bodies: [
      placeGround(),
      placeBody("a", createPersonRig(h, mass), {
        place: { position: { x: 0, y: 0.48 * h, z: 0.025 * h }, rotation: TRIAL_ORIGIN.rotation },
        values: [
          ...PUNCH_WAYS.map(({ of, axis, start }) => ({ of, axis, value: start })),
          { of: "leftShoulder", axis: "x", value: 40 }, { of: "leftElbow", axis: "bend", value: 120 },
        ],
      }),
      placeBody("b", createPersonRig(h, mass), {
        in: under, place: { position: { x: 0, y: 0.48 * h, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
        values: [{ of: "leftShoulder", axis: "x", value: 40 }, { of: "leftElbow", axis: "bend", value: 110 }],
      }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("contact", PUNCH_SECONDS), momentAt("turned", PUNCH_SECONDS - 0.237),
      { type: "condition", id: "late", location: TRIAL_LOCATION, when: spanOf(atMoment("contact")), that: touching(fist, head) },
      {
        type: "instant", id: "met", location: TRIAL_LOCATION,
        at: { type: "event", after: atMoment("turned"), that: { type: "any", of: [touching(fist, guard), touching(fist, head), { type: "active", statement: "late" }] } },
      },
      ...strikerStands("stands", spanOf(atMoment("begin"), atMoment("met"))),
      ...otherStands("stands", spanOf(atMoment("begin"), atMoment("met"))),
      {
        type: "group", id: "blow", location: TRIAL_LOCATION, until: atMoment("met"),
        statements: [
          place("meets", moment(atMoment("contact")), tip, chinAlone, { x: 0, y: 0, z: 0 }),
          {
            type: "goal", id: "speed", location: TRIAL_LOCATION, when: moment(atMoment("contact")),
            aim: {
              type: "measure", within: { least: -3, most: -3 }, tolerance: 0.3,
              measure: { type: "rate", of: { type: "distance", from: chinAlone, to: onBody("a", "rightKnuckles"), along: { x: 0, y: 1, z: 0 } } },
            },
          },
          ...punchWith("a", front, rear),
        ],
      },
      ...guards("guards", spanOf(atMoment("begin"), atMoment("met"))),
      ...(variation === "missed" ? [{
        ...place("evades", moment(atMoment("contact")), chin, chinAlone, { x: 0.25 }), approach: { from: atMoment("contact", -0.2) },
      }] : []),
      {
        type: "meeting", id: "solid", location: TRIAL_LOCATION, during: spanOf(atMoment("begin")),
        a: partsOf("a", "rightUpperArm", "rightForearm", "rightHand"), b: { bodies: ["b"] }, law: { type: "solid" },
      },
      { type: "meeting", id: "onGuard", location: TRIAL_LOCATION, during: spanOf(atMoment("begin")), a: fist, b: guard, law: { type: "solid", rebound: 0 } },
      {
        type: "choice", id: "outcome", location: TRIAL_LOCATION, at: atMoment("met"),
        groups: [
          { id: "blocked", when: touching(fist, guard), statements: blocked },
          { id: "landed", when: touching(fist, head), statements: landed },
          { id: "missed", statements: missed },
        ],
      },
      { type: "instant", id: "again", location: TRIAL_LOCATION, bounds: [{ after: atEdge("outcome", "end"), least: 0, most: 0 }] },
    ],
  };
}
