import type { AutoMovieHumanSide } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionWorkout } from "../../../templates/activity/exercise/AutoMovieMotionWorkout";
import { FINGERS } from "./FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handCase } from "./handCase";
import { legSeen } from "./legSeen";
import { onSides } from "./onSides";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { setCase } from "./setCase";
import { standingCase } from "./standingCase";
import { standsStill } from "./standsStill";
import { still } from "./still";

/**
 * Squats, raised knees and stretches of the side and of the neck.
 *
 * All metres, degrees and seconds are chosen.
 *
 * @todo Stretches in which a hand holds a foot or an elbow, and the sole that stands on the other
 *   thigh, wait for sites on the skin.
 */
export function drillCases(): readonly IStagedCase[] {
  return [squat(), ...SIDES.flatMap((side) => [kneeRaise(side), sideStretch(side), neckStretch(side)])];
}

/** The hips go back and down until the thighs are level, with straight arms ahead against their weight. */
function squat(): IStagedCase {
  const [reach, hold, back, lean] = [1, 0.3, 1, 50];
  const period: number = reach + hold + back;
  const hips = (y: number, z: number) => ({ root: setCase.hipsAt({ y, z }), bends: [] });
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
              { ...hips(-0.37, -0.32), name: "low", share: reach / period, until: (reach + hold) / period, named: [setCase.chestAt({ z: -0.1 })] },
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
function kneeRaise(side: AutoMovieHumanSide): IStagedCase {
  const [count, reach, hold] = [2, 1, 0.3];
  const over: number = side === "left" ? -0.08 : 0.08;
  const each: readonly number[] = Array.from({ length: count }, (_, index) => index + 1);
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const hangs = { hips: { x: over }, arms: [0, 5] } as const;
  const raised = [footRaised(side, { y: 0.43, z: 0.42 })];
  return setCase(`drill-kneeRaise-${side}`, {
    positions: [
      { ...hangs, name: "loaded", arrives: 0.4 },
      ...each.flatMap((n) => [
        { ...hangs, name: `top${n}`, arrives: reach, feet: raised }, { ...hangs, name: `held${n}`, arrives: hold, feet: raised }, { ...hangs, name: `stood${n}`, arrives: reach }, { ...hangs, name: `ready${n}`, arrives: 0.2 },
      ]),
      { name: "rest", arrives: 0.4, hips: {}, arms: [0, 5] },
    ],
    contacts: [
      ...PARTS.map((part) => footing(`${other}${part}`, {}, { from: "begin", to: null, sets: null })),
      ...PARTS.flatMap((part) => [
        footing(`${side}${part}`, {}, { from: "begin", to: "loaded", sets: null }),
        // It touches the ground between two of them.
        ...each.map((n) => footing(`${side}${part}`, {}, { from: `stood${n}`, to: n === count ? null : `ready${n}`, sets: null })),
      ]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also: each.flatMap((n) => [legSeen.levelThigh(side, `set/top${n}`), legSeen.bent(side, `set/top${n}`, 75, 105)]),
  });
}

/** One arm goes over the head, and the trunk bends away from it over feet that stay. */
function sideStretch(side: AutoMovieHumanSide): IStagedCase {
  const [reach, hold, back] = [1, 2, 1];
  // A positive abduction bends to the right.
  const away: number = side === "right" ? -1 : 1;
  const bent: playRows.IShown = { "spine.abduction": 12 * away, "chest.abduction": 9 * away };
  const head = onPart("a", "head");
  return handCase(`drill-sideStretch-${side}`, {
    wears: bent, back, strokes: [{ arrives: reach, lasts: hold, hands: { [side]: { fingers: FINGERS.flat, at: { out: 0.06, up: 0.76, ahead: 0.03, fingers: { x: -0.4, y: 1, z: 0 }, palm: { x: -1, y: 0, z: 0 } } } } }],
    also: ["stroke0", "left0"].flatMap((moment) => [
      promised(`the head goes over at ${moment}`, here(), at(`gesture/${moment}`), { type: "distance", from: held(head, STAGE_START), to: head, along: { x: away === 1 ? -1 : 1, y: 0, z: 0 } }, { least: 0.1 }),
      promised(`the hand is over the head at ${moment}`, here(), at(`gesture/${moment}`), { type: "distance", from: head, to: onPart("a", `${side}Palm`), along: UP }, { least: 0.15 }),
    ]),
  });
}

/** The ear goes toward one shoulder, which stays down. */
function neckStretch(side: AutoMovieHumanSide): IStagedCase {
  const [reach, hold, back] = [1, 2, 1];
  const toward: number = side === "right" ? 1 : -1;
  const bent: playRows.IShown = { "neck.abduction": 18 * toward, "head.abduction": 14 * toward };
  const shoulder = onPart("a", `${side}UpperArm`);
  return standingCase(`drill-neckStretch-${side}`, 0.3 + reach + hold + back + 0.3, () => [
    playRows("bends", 0.3, [[0, still(bent)], [reach, bent], [hold, bent], [back, still(bent)]]),
    ...["key1", "key2"].flatMap((key) => [
      promised(`the head lies over at ${key}`, here(), at(`bends/${key}`), { type: "angle", a: { type: "world" }, axisA: UP, b: onPart("a", "head"), axisB: UP }, { least: 28 }),
      promised(`the shoulder stays at ${key}`, here(), at(`bends/${key}`), { type: "distance", from: held(shoulder, STAGE_START), to: shoulder }, { most: 0.02 }),
    ]),
  ]);
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const PARTS = ["Heel", "ToePads"] as const;
const UP = { x: 0, y: 1, z: 0 };
