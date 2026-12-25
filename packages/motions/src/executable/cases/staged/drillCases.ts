import type { AutoMovieBodySide } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionWorkout } from "../../../templates/activity/exercise/AutoMovieMotionWorkout";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handCase } from "./handCase";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { setCase } from "./setCase";
import { standingCase } from "./standingCase";
import { standsStill } from "./standsStill";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";
import { HANGING } from "../../../internal/whole-body/HANGING";

/**
 * Squats, raised knees, stretches of a thigh, the side, a shoulder and the neck, and the pose of a tree.
 *
 * All metres, degrees and seconds are chosen.
 */
export function drillCases(): readonly IStagedCase[] {
  return [squat(), ...SIDES.flatMap((side) => [kneeRaise(side), quadStretch(side), sideStretch(side), shoulderStretch(side), neckStretch(side), treePose(side)])];
}

/** The hips go back and down until the thighs are level, with straight arms ahead against their weight. */
function squat(): IStagedCase {
  const [reach, hold, back, lean] = [1, 0.3, 1, 50];
  const period: number = reach + hold + back;
  const hips = (y: number, z: number) => ({ root: setCase.hipsAt(limbs.metres({ y, z })), bends: [] });
  const passes: readonly number[] = [0, 1];
  const [first, ...others] = passes.flatMap((): readonly handCase.IStroke[] => [
    { arrives: reach, lasts: hold, hands: onSides({ fingers: FINGERS.flat, at: armAt(90 + lean, 0) }) }, { arrives: back, hands: onSides({ at: armAt(0, 5) }) },
  ]);
  return handCase("drill-squat", {
    back: null, strokes: [first!, ...others],
    stands: () => [
      standsStill("a", here()),
      AutoMovieMotionWorkout.workout({
        id: "squats", location: here(), from: at(STAGE_START.id, setCase.BEGIN), holds: [], returns: [], stance: UNSTATED,
        set: {
          period: { least: period, most: period }, count: passes.length,
          parts: [{
            id: "body", phase: 0, contacts: [], joints: [],
            positions: [
              { ...hips(-0.37, -0.32), name: "low", share: reach / period, until: (reach + hold) / period, named: [setCase.chestAt(limbs.metres({ z: -0.1 }))] },
              { ...hips(0, 0), name: "high", share: 1, named: [setCase.chestAt({})] },
            ],
          }],
        },
      }),
    ],
    also: passes.flatMap((pass) => SIDES.flatMap((side) => [
      legSeen.levelThigh(side, `squats/way/set/way/low${pass}`), legSeen.bent(side, `squats/way/set/way/high${pass}`, -2, 25),
    ])),
  });
}

/** The weight goes over one foot, and the thigh of the other leg comes level with its shank hanging, twice. */
function kneeRaise(side: AutoMovieBodySide): IStagedCase {
  const [count, reach, hold] = [2, 1, 0.3];
  const over: number = -0.086 * outOf(side);
  const each: readonly number[] = Array.from({ length: count }, (_, index) => index + 1);
  const other: AutoMovieBodySide = otherOf(side);
  const hangs = { hips: limbs.legs({ x: over }), arms: HANGING } as const;
  const raised = [footRaised(side, limbs.legs({ y: 0.462, z: 0.452 }))];
  return setCase(`drill-kneeRaise-${side}`, {
    positions: [
      { ...hangs, name: "loaded", arrives: 0.4 },
      ...each.flatMap((n) => [
        { ...hangs, name: `top${n}`, arrives: reach, feet: raised }, { ...hangs, name: `held${n}`, arrives: hold, feet: raised }, { ...hangs, name: `stood${n}`, arrives: reach }, { ...hangs, name: `ready${n}`, arrives: 0.2 },
      ]),
      { name: "rest", arrives: 0.4, hips: {}, arms: HANGING },
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`${other}${part}`, {}, { from: "begin", to: null, sets: null })),
      ...FOOT_PARTS.flatMap((part) => [
        footing(`${side}${part}`, {}, { from: "begin", to: "loaded", sets: null }),
        // It touches the ground between two of them.
        ...each.map((n) => footing(`${side}${part}`, {}, { from: `stood${n}`, to: n === count ? null : `ready${n}`, sets: null })),
      ]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: each.flatMap((n) => [legSeen.levelThigh(side, `set/top${n}`), legSeen.bent(side, `set/top${n}`, 75, 105)]),
  });
}

/** The heel is drawn to the buttock, and the fingers of the same side hook over the instep. */
function quadStretch(side: AutoMovieBodySide): IStagedCase {
  const over: number = -0.086 * outOf(side);
  const [pad, instep] = [onPart("a", `${side}MiddlePad`), onPart("a", `${side}FootTop`)];
  return onOneLeg(`drill-quadStretch-${side}`, side, {
    hips: limbs.legs({ x: over, z: 0.032 }), chest: limbs.legs({ x: over, z: -0.032 }), arms: HANGING, feet: [footRaised(side, limbs.legs({ y: 1.043, z: -0.462 }))],
    hands: { [side]: { fingers: HOOKED } }, meets: [[`${side}MiddlePad`, facing(instep), tilted(50)]],
  }, {
    also: [
      legSeen.bent(side, "set/held", 130, 140),
      promised("the heel is at the buttock", here(), at("set/held"), { type: "distance", from: onPart("a", `${side}Heel`), to: onPart("a", "seat") }, { most: limbs.leg(0.268) }),
      promised("the hand keeps the foot", here(), during(at("set/held"), at("set/leaves")), { type: "distance", from: pad, to: instep }, { most: 0.03 }),
    ],
  });
}

/**
 * The sole stands on the inside of the other thigh, and both hands are over the head.
 *
 * The knee folds by 140 degrees, so the sole comes to the thigh a little above the other knee.
 */
function treePose(side: AutoMovieBodySide): IStagedCase {
  const out: number = outOf(side);
  const other: AutoMovieBodySide = otherOf(side);
  const hip = onPart("a", `${side}UpperLeg`);
  return onOneLeg(`drill-treePose-${side}`, side, {
    hips: limbs.legs({ x: -0.086 * out }), arms: HANGING, hands: onSides({ fingers: FINGERS.flat, at: { ...limbs.reach(0.172, 1.31, 0.052), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } } }),
  }, {
    stands: { a: shifted(onPart("a", `${other}ThighInner`), { z: -0.18 }), b: onPart("a", `${side}Sole`), hold: tilted(45) },
    also: [
      promised("the knee opens to its side", here(), at("set/held"), { type: "distance", from: held(hip, STAGE_START), to: onPart("a", `${side}LowerLeg`), along: { x: out, y: 0, z: 0 } }, { least: limbs.metre(0.1) }),
      ...SIDES.map((hand) => promised(`the ${hand} hand is over the head`, here(), at("set/held"), { type: "distance", from: onPart("a", "head"), to: onPart("a", `${hand}Palm`), along: AXES.up }, { least: limbs.arm(0.259) })),
    ],
  });
}

/** One foot leaves the ground for a pose that is held for two seconds, and comes back to its place. */
function onOneLeg(name: string, side: AutoMovieBodySide, pose: Omit<setCase.IPosition, "name" | "arrives">, { stands, also }: {
  /** What the foot stands on meanwhile. Absent, the pose places it. */
  readonly stands?: Pick<setCase.ISet["contacts"][number], "a" | "b" | "hold">;
  readonly also: setCase.ISet["also"];
}): IStagedCase {
  const other: AutoMovieBodySide = otherOf(side);
  const hangs = { hips: limbs.legs({ x: -0.086 * outOf(side) }), arms: HANGING } as const;
  return setCase(name, {
    positions: [
      { ...hangs, name: "loaded", arrives: 0.4 }, { ...pose, name: "held", arrives: 1 }, { ...pose, name: "leaves", arrives: 2 },
      { ...hangs, name: "stood", arrives: 1 }, { name: "rest", arrives: 0.4, hips: {}, arms: HANGING },
    ],
    contacts: [
      ...FOOT_PARTS.flatMap((part) => [
        footing(`${other}${part}`, {}, { from: "begin", to: null, sets: null }), footing(`${side}${part}`, {}, { from: "begin", to: "loaded", sets: null }),
        footing(`${side}${part}`, {}, { from: "stood", to: null, sets: stands === undefined ? null : "leaves" }),
      ]),
      ...(stands === undefined ? [] : [{ ...stands, from: "held", to: "leaves", sets: "loaded" }]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also,
  });
}

/** The straight arm lies across the chest, and the other palm draws it there by the elbow. */
function shoulderStretch(side: AutoMovieBodySide): IStagedCase {
  const other: AutoMovieBodySide = otherOf(side);
  return handCase(`drill-shoulderStretch-${side}`, {
    back: 1,
    strokes: [{
      arrives: 1, lasts: 2, meets: [[`${other}Palm`, facing(onPart("a", `${side}Elbow`)), tilted(45)]],
      hands: { [side]: { fingers: FINGERS.flat, at: { ...limbs.reach(-0.534, 0.31, 0.621), fingers: { x: -0.8, y: 0, z: 0.6 }, palm: AXES.down } }, [other]: { fingers: FINGERS.eased } },
    }],
    also: ["stroke0", "left0"].flatMap((moment) => [
      promised(`the arm is straight at ${moment}`, here(), at(`gesture/${moment}`), { type: "coordinate", coordinate: { body: "a", of: `${side}LowerArm`, axis: "flexion" } }, { most: 20 }),
      promised(`the hand is on the other side at ${moment}`, here(), at(`gesture/${moment}`), { type: "distance", from: onPart("a", "chest"), to: onPart("a", `${side}Palm`), along: { x: -outOf(side), y: 0, z: 0 } }, { least: limbs.arm(0.173) }),
    ]),
  });
}

/** One arm goes over the head, and the trunk bends away from it over feet that stay. */
function sideStretch(side: AutoMovieBodySide): IStagedCase {
  const [reach, hold, back] = [1, 2, 1];
  // A positive abduction bends to the right.
  const away: number = outOf(side);
  const bent: playRows.IShown = { "spine.abduction": 12 * away, "chest.abduction": 9 * away };
  const head = onPart("a", "head");
  return handCase(`drill-sideStretch-${side}`, {
    wears: bent, back, strokes: [{ arrives: reach, lasts: hold, hands: { [side]: { fingers: FINGERS.flat, at: { ...limbs.reach(0.103, 1.31, 0.052), fingers: { x: -0.4, y: 1, z: 0 }, palm: { x: -1, y: 0, z: 0 } } } } }],
    also: ["stroke0", "left0"].flatMap((moment) => [
      promised(`the head goes over at ${moment}`, here(), at(`gesture/${moment}`), { type: "distance", from: held(head, STAGE_START), to: head, along: { x: away === 1 ? -1 : 1, y: 0, z: 0 } }, { least: limbs.metre(0.1) }),
      promised(`the hand is over the head at ${moment}`, here(), at(`gesture/${moment}`), { type: "distance", from: head, to: onPart("a", `${side}Palm`), along: AXES.up }, { least: limbs.metre(0.15) }),
    ]),
  });
}

/** The ear goes toward one shoulder, which stays down. */
function neckStretch(side: AutoMovieBodySide): IStagedCase {
  const [reach, hold, back] = [1, 2, 1];
  const toward: number = side === "right" ? 1 : -1;
  const bent: playRows.IShown = { "neck.abduction": 18 * toward, "head.abduction": 14 * toward };
  const shoulder = onPart("a", `${side}UpperArm`);
  return standingCase(`drill-neckStretch-${side}`, 0.3 + reach + hold + back + 0.3, () => [
    playRows("bends", 0.3, [[0, still(bent)], [reach, bent], [hold, bent], [back, still(bent)]]),
    ...["key1", "key2"].flatMap((key) => [
      promised(`the head lies over at ${key}`, here(), at(`bends/${key}`), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: onPart("a", "head"), axisB: AXES.up }, { least: 28 }),
      promised(`the shoulder stays at ${key}`, here(), at(`bends/${key}`), { type: "distance", from: held(shoulder, STAGE_START), to: shoulder }, { most: 0.02 }),
    ]),
  ]);
}

/** Fingers that hook over a foot behind the body. */
const HOOKED = { Thumb: [10, 15, 10], Index: [60, 50, 20], Middle: [60, 50, 20], Ring: [60, 50, 20], Little: [60, 50, 20] } as const;
