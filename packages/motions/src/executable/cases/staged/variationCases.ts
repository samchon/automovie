import type { IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingManner, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { after } from "../../../internal/statement/after";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { rotatedBy } from "../../../internal/test/staging/rotatedBy";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionVariation } from "../../../primitives/variation/AutoMovieMotionVariation";
import { AutoMovieMotionStriking } from "../../../templates/activity/striking/AutoMovieMotionStriking";
import { AutoMovieMotionJump } from "../../../templates/locomotion/airborne/AutoMovieMotionJump";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { ballAct } from "./ballAct";
import { bodySeen } from "./bodySeen";
import { bodyWish } from "./bodyWish";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { propAct } from "./propAct";
import { standingCase } from "./standingCase";

/**
 * Nobody does a thing twice alike: a hand that shows a palm again and again, raps on a board, a
 * row of persons who wave, balls that leave the hand sooner or later, and a stance that sways.
 *
 * Every level is a set of numbers of this file, and the same declaration takes each of them. All
 * numbers are chosen where no source is named.
 */
export function variationCases(): readonly IStagedCase[] {
  return [
    ...LEVELS.map(shownAgain),
    ...(["novice", "elite"] as const).map(rapped),
    waved(),
    ...[1, 2, 3].map(thrown),
    ...(["novice", "elite"] as const).map(stood),
    ...(["novice", "elite"] as const).map(struck),
    ...(["novice", "elite"] as const).map(jumped),
  ];
}

/** How far somebody misses. Habit and chance each miss by as much. */
interface ISkill {
  /** Of a place, metres along each axis. */
  readonly place: AutoMovieMotionVariation.ISpread;

  /** Of a moment, seconds. */
  readonly time: AutoMovieMotionVariation.ISpread;

  /** Metres within which every place lies that habit and chance leave together, along all three axes. */
  readonly farthest: number;
}

/** The sets by their names. No draw lies farther off than two deviations. */
const SKILLS = {
  novice: { place: { law: "normal", deviation: 0.014, most: 0.028 }, time: { law: "normal", deviation: 0.035, most: 0.07 }, farthest: 0.097 },
  practised: { place: { law: "normal", deviation: 0.01, most: 0.02 }, time: { law: "normal", deviation: 0.025, most: 0.05 }, farthest: 0.0693 },
  elite: { place: { law: "normal", deviation: 0.0056, most: 0.0112 }, time: { law: "normal", deviation: 0.014, most: 0.028 }, farthest: 0.0388 },
  steady: { place: { law: "normal", deviation: 0, most: 0 }, time: { law: "normal", deviation: 0, most: 0 }, farthest: 0 },
} as const satisfies Record<string, ISkill>;
const LEVELS = ["novice", "practised", "elite", "steady"] as const;
type ILevel = (typeof LEVELS)[number];

/** Repeats, and the seconds from one to the next. */
const COUNT = 6;
const EACH = 0.8;
const FIRST = 0.9;

/** The palm is shown at one place again and again. Moment `shown<n>` is that of a repeat and `planned<n>` that of its plan. */
function shownAgain(level: ILevel): IStagedCase {
  const { place, time, farthest } = SKILLS[level];
  const each = { x: place, y: place, z: place };
  const palm = onPart("a", "rightPalm");
  const mark = worldAt(variationCases.MARK);
  return standingCase(`variation-palm-${level}`, FIRST + COUNT * EACH + 0.4, () => {
    const moments = Array.from({ length: COUNT }, (_, index) => planned("shown", index, time));
    const [first, ...others] = moments.flatMap((_, index) => [
      propAct.comes(palm, AutoMovieMotionVariation.offPlace({ target: mark, habit: each, chance: each, key: "mark" }), at(`shown${index}`)), propAct.comes(palm, worldAt({ x: -0.22, y: 1.05, z: 0.3 }), 0.35),
    ]);
    return [
      ...moments.flat(), propAct.passes("shows", BEGIN, [first!, ...others]), propAct.shapes("opens", STAGE_START, "right", FINGERS.flat, 0.3, null),
      manner("a", ["shows", ...moments.flat().map(({ id }) => id)], 7),
      ...moments.map((_, index) => bodySeen.apart(palm, mark, `shows/arrival${2 * index}`, { most: farthest })),
    ];
  });
}

/** The knuckles rap a small board. All raps land on it, wherever they land. */
function rapped(level: ILevel): IStagedCase {
  const { place, time } = SKILLS[level];
  const flat = { x: place, z: place };
  const [half, count] = [0.1, 5] as const;
  const { start: _, ...plate } = placeBox({ id: "board", half: { x: half, y: 0.01, z: half }, mass: null, at: ORIGIN });
  const board: IAutoMovieStagingBody = { ...plate, start: { in: { type: "world" }, place: { position: { x: -0.17, y: 1.3, z: 0.5 }, rotation: rotatedBy("x", -90) } } };
  const knuckles = shifted(onPart("a", "rightPalm"), { y: -0.01, z: 0.05 }, turnedBy("x", 90));
  const top = onPart("board", "top");
  return companyCase(`variation-rap-${level}`, {
    seconds: FIRST + count * EACH + 0.3, boxes: [board],
    does: () => {
      const moments = Array.from({ length: count }, (_, index) => planned("rap", index, time));
      const [first, ...others] = moments.map((_, index) => ({ on: AutoMovieMotionVariation.offPlace({ target: top, habit: flat, chance: flat, key: "board" }), when: at(`rap${index}`) }));
      return [
        ...moments.flat(), propAct.shapes("fist", STAGE_START, "right", FINGERS.fist, 0.4, null),
        propAct.pressesAt("raps", BEGIN, knuckles, [first!, ...others], 0.08, { clear: 0.06, hold: propAct.nearly(35) }), manner("a", ["raps", ...moments.flat().map(({ id }) => id)], 11),
        ...moments.flatMap((_, index) => [AXES.left, AXES.up].map((along) => bodySeen.past(knuckles, top, along, `raps/contact${index}`, { least: -half, most: half }))),
      ];
    },
  });
}

/** Four persons wave by one declaration, and each begins at an own moment, `raised <person>`. */
function waved(): IStagedCase {
  const hand = (person: string, x: number, y: number, seconds: number | IAutoMovieInstantReference) => propAct.comes(onPart(person, "rightPalm"), bodyWish.aimed(person, { x, y, z: 0.2 }, AXES.ahead, AXES.up), seconds, propAct.within(25));
  return companyCase("variation-crowd", {
    seconds: 3, persons: variationCases.CROWD.map((id, index) => ({ id, at: { x: 1.4 * index, y: 0, z: 0 } })),
    does: () => variationCases.CROWD.flatMap((person): readonly IAutoMovieStagingStatement[] => {
      const moments = AutoMovieMotionVariation.offMoment({ id: `raised ${person}`, location: here(), planned: at(STAGE_START.id, 0.9), habit: SKILLS.elite.time, chance: SKILLS.elite.time, key: "raised" });
      const swings = Array.from({ length: 3 }, () => [hand(person, -0.42, 1.55, 0.2), hand(person, -0.3, 1.58, 0.2)]).flat();
      return [
        ...moments, propAct.passes(`${person} waves`, BEGIN, [hand(person, -0.3, 1.58, at(`raised ${person}`)), ...swings]), manner(person, moments.map(({ id }) => id), 3),
        bodySeen.past(onPart(person, "rightPalm"), onPart(person, "chest"), AXES.up, `${person} waves/arrival0`, { least: limbs.metre(0.1, person) }),
      ];
    }),
  });
}

/** A ball leaves the hand a little sooner or later each time, and reaches the same mark all the same. */
function thrown(seed: number): IStagedCase {
  const mark = worldAt({ x: 0, y: 1.2, z: 3 });
  return companyCase(`variation-throw-${seed}`, {
    seconds: 2.6, things: () => [ballAct.ball("handball")],
    does: () => [
      ...ballAct.throws({
        kind: "handball", hands: [{ side: "right", lies: { x: 0, y: 0.1, z: -1 } }], release: { x: -0.22, y: 1.5, z: 0.4 }, back: { x: -0.08, y: 0, z: -0.45 }, leaves: { target: mark, arrives: 0.45 }, preparation: 0.7,
        delivery: { type: "drawn", law: "normal", mean: 0.26, deviation: 0.02, most: 0.04, per: "occurrence", key: "delivery", seed },
      }),
      bodySeen.apart(onPart("ball", "grip"), mark, "throw/arrival", { most: 0.01 }),
    ],
  });
}

/**
 * Metres by which the centre of a stance goes to and fro, of somebody who sways much and little.
 *
 * @reference [Perrin et al. 2002](https://doi.org/10.1016/S0966-6362(01)00149-7): postural balance control ratio.
 * @reference [Prieto et al. 1996](https://doi.org/10.1109/10.532130): measures of postural steadiness sway amplitude.
 */
const SWAYS = { novice: 0.0096, elite: 0.006 } as const;

/** The hips wander over feet that stay, to the side and ahead, each by an own noise. */
function stood(level: keyof typeof SWAYS): IStagedCase {
  return standingCase(`variation-stand-${level}`, 8, () => [
    ...([["aside", AXES.left, 5], ["ahead", AXES.ahead, 6]] as const).map(([id, move, seed]) => AutoMovieMotionPosture.layOver({
      id: `sways ${id}`, location: here(), from: STAGE_START, lasts: null, ramp: 0.5, size: SWAYS[level], law: { type: "noise", seed, frequency: 0.4, parts: 2 }, on: [{ type: "frame", frame: onPart("a"), in: { type: "world" }, move }],
    })),
    bodySeen.moved(onPart("a"), STAGE_START.id, [STAGE_START.id, null], { most: SWAYS[level] * Math.SQRT2 + 0.001 }),
  ]);
}

/** Skill values fed to per-act timing tables in combat and locomotion variation cases (chosen scale). */
const SKILL_VALUES = { novice: 0, elite: 1 } as const;

/** A straight blow whose delivery speed reads a skill table and whose impact point spreads by seed. */
function struck(level: keyof typeof SKILL_VALUES): IStagedCase {
  const { place, farthest } = SKILLS[level];
  const flat = { x: place, z: place };
  const { start: _, ...plate } = placeBox({ id: "pad", half: { x: 0.12, y: 0.04, z: 0.12 }, mass: null, at: ORIGIN });
  const pad: IAutoMovieStagingBody = { ...plate, start: { in: { type: "world" }, place: { position: { x: 0, y: 1.35, z: 0.72 }, rotation: rotatedBy("x", -90) } } };
  const knuckles = shifted(onPart("a", "rightPalm"), { y: -0.01, z: 0.05 }, turnedBy("x", 90));
  const face = onPart("pad", "top");
  return companyCase(`variation-strike-${level}`, {
    seconds: 2.2, boxes: [pad],
    does: () => [
      propAct.shapes("fist", STAGE_START, "right", FINGERS.fist, 0.3, null),
      AutoMovieMotionStriking.blow({
        id: "strike", location: here(), from: BEGIN, end: knuckles,
        target: AutoMovieMotionVariation.offPlace({ target: face, habit: flat, chance: flat, key: "strike" }),
        speed: { along: AXES.ahead, value: 4, tolerance: 0.5 },
        windup: { type: "place", turn: { x: 0, y: -0.05, z: -0.3 } },
        between: { a: { bodies: ["a"] }, b: { bodies: ["pad"] } },
        law: { type: "solid" },
        preparation: { type: "table", by: "skill", rows: [{ at: 0, value: 0.42 }, { at: 1, value: 0.28 }] },
        delivery: { type: "table", by: "skill", rows: [{ at: 0, value: 0.26 }, { at: 1, value: 0.14 }] },
        finish: 0.25,
        grips: [], holds: null, goes: null, raises: [], returns: [], bearings: [], balanced: [], root: null, named: [], free: [],
      }),
      AutoMovieMotionVariation.manner({
        id: "manner of a", location: here(), body: "a", during: during(STAGE_START, null),
        of: ["strike"], values: [{ name: "skill", value: SKILL_VALUES[level] }], seed: 13,
      }),
      bodySeen.apart(knuckles, face, "strike/contact", { most: farthest + 0.02 }),
    ],
  });
}

/** A standing jump whose crouch, push and recovery read a per-act skill table through a manner. */
function jumped(level: keyof typeof SKILL_VALUES): IStagedCase {
  return companyCase(`variation-jump-${level}`, {
    seconds: 2.8, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionJump.jump({
        id: "hop", location: here(), from: STAGE_START, body: "a", still: 0.25,
        sinks: { type: "table", by: "skill", rows: [{ at: 0, value: 0.48 }, { at: 1, value: 0.32 }] },
        pushes: { type: "table", by: "skill", rows: [{ at: 0, value: 0.32 }, { at: 1, value: 0.22 }] },
        low: { hips: { y: -0.2, z: -0.1 }, chest: { z: 0.04 } },
        absorbed: { hips: { y: -0.18, z: -0.12 }, chest: { z: 0.03 } },
        absorbs: { type: "table", by: "skill", rows: [{ at: 0, value: 0.36 }, { at: 1, value: 0.26 }] },
        stands: { type: "table", by: "skill", rows: [{ at: 0, value: 0.56 }, { at: 1, value: 0.42 }] },
        flight: 0.36, ahead: 0.3,
      }),
      AutoMovieMotionVariation.manner({
        id: "manner of a", location: here(), body: "a", during: during(STAGE_START, null),
        of: ["hop"], values: [{ name: "skill", value: SKILL_VALUES[level] }], seed: 17,
      }),
      bodySeen.moved(onPart("a"), "hop/takeoff", "hop/air", { least: 0.05 }, AXES.up),
    ],
  });
}

/** The planned moment of a repeat, and the one that it has by habit and by chance. */
function planned(name: string, index: number, time: AutoMovieMotionVariation.ISpread) {
  const plan = { ...after(`${name} plan${index}`, STAGE_START, FIRST + index * EACH), location: here() };
  return [plan, ...AutoMovieMotionVariation.offMoment({ id: `${name}${index}`, location: here(), planned: at(plan.id), habit: time, chance: time, key: name })];
}

/** The seed of what a person does, for the statements that are named. */
function manner(body: string, of: readonly string[], seed: number): IAutoMovieStagingManner {
  return AutoMovieMotionVariation.manner({ id: `manner of ${body}`, location: here(), body, during: during(STAGE_START, null), of, seed });
}

export namespace variationCases {
  /** Where the palm is meant to be shown. */
  export const MARK: IAutoMovieVector3 = { x: -0.2, y: 1.3, z: 0.42 };

  /** Who waves. */
  export const CROWD = ["a", "b", "c", "d"] as const;

  /** Shared skill levels used by the variation cases. */
  export const SKILL_LEVELS = SKILLS;

  /** Shared postural sway amplitudes used by the standing variation cases. */
  export const STAND_SWAYS = SWAYS;

  /** Shared repeat timing of the palm variation cases. */
  export const PALM_SCHEDULE = { count: COUNT, first: FIRST, each: EACH } as const;
}
