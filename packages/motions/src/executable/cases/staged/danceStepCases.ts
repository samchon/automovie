import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import type { sized } from "../../../internal/whole-body/sized";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Figures of a dance on the spot, one step or sway for each beat of 0.5 seconds. Moment `beat<n>`
 * is that of beat `n`, counted from 1.
 *
 * All degrees and shares of the limbs are chosen.
 */
export function danceStepCases(): readonly IStagedCase[] {
  return [
    // Out to the right and closed, back to the left and closed.
    stepped("step-touch", [["right", -0.27, 0], ["left", -0.27, 0], ["left", 0, 0], ["right", 0, 0]]),
    stepped("box-step", [["left", 0, 0.27], ["right", 0.16, 0.27], ["left", 0.16, 0.27], ["right", 0.16, 0], ["left", 0, 0], ["right", 0, 0]]),
    bounces(), sways(), spin("spin", false), spin("underarm-turn", true),
  ];
}

/** The foot, and how many legs to the left and ahead of where the body stood it comes down. */
type IStep = readonly [side: AutoMovieBodySide, left: number, ahead: number];

/** One foot after the other comes down at its place, each on a beat. */
function stepped(name: string, steps: readonly IStep[]): IStagedCase {
  /** Where a foot stands after so many steps. */
  const placed = (side: AutoMovieBodySide, count: number): sized.IPlace => {
    const last = steps.slice(0, count).filter(([foot]) => foot === side).at(-1);
    return last === undefined ? {} : { x: last[1], z: last[2] };
  };
  const over = (side: AutoMovieBodySide, count: number) => {
    const { x = 0, z = 0 } = placed(side, count);
    return limbs.legs({ x: x + 0.065 * outOf(side), y: -0.022, z });
  };
  return setCase(`exercise-dance-${name}`, {
    positions: [
      { name: "loads", arrives: 0.3, hips: over(otherOf(steps[0]![0]), 0), arms: SOFT },
      ...steps.flatMap(([side, x, z], index): readonly setCase.IPosition[] => {
        const [n, from] = [index + 1, placed(side, index)];
        const next: AutoMovieBodySide = steps[index + 1]?.[0] ?? side;
        const swings = { [side]: { at: armAt(-12, 45) }, [otherOf(side)]: { at: armAt(22, 55) } };
        return [
          { name: `passes${n}`, arrives: BEAT * 0.55, hips: over(otherOf(side), index), arms: SOFT, feet: [footRaised(side, limbs.legs({ x: ((from.x ?? 0) + x) / 2, y: 0.054, z: ((from.z ?? 0) + z) / 2 }))] },
          // The weight then goes over the foot that stays for the next step.
          { name: `beat${n}`, arrives: BEAT * 0.45, hips: index === steps.length - 1 ? limbs.legs({ x: 0, y: -0.011 }) : over(otherOf(next), n), arms: SOFT, hands: swings },
        ];
      }),
      { name: "stood", arrives: 0.5, hips: {}, arms: HANGING },
    ],
    contacts: SIDES.flatMap((side) => {
      const own = steps.flatMap(([foot], index) => (foot === side ? [index] : []));
      // A foot leaves on the beat before its own.
      const leaves = (index: number | undefined): string | null => (index === undefined ? null : index === 0 ? "loads" : `beat${index}`);
      return FOOT_PARTS.flatMap((part): readonly IContact[] => [
        footing(`${side}${part}`, {}, { from: "begin", to: leaves(own[0]), sets: null }),
        ...own.map((index, order) => footing(`${side}${part}`, limbs.legs(placed(side, index + 1)), { from: `beat${index + 1}`, to: leaves(own[order + 1]), sets: null })),
      ]);
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: `beat${steps.length}`, to: null }],
    also: [
      seen.moved("hips", "set/still", "set/stood", { most: limbs.leg(0.053) }),
      ...steps.flatMap(([side, x, z], index) => {
        const { x: left = 0, z: ahead = 0 } = placed(side, index);
        const far: number = Math.hypot(x - left, z - ahead);
        return far === 0 ? [] : [seen.moved(`${side}Sole`, index === 0 ? "set/still" : `set/beat${index}`, `set/beat${index + 1}`, { least: limbs.leg(far - 0.043), most: limbs.leg(far + 0.043) })];
      }),
    ],
  });
}

/** The hips sink on every beat and rise between the beats. */
function bounces(): IStagedCase {
  return planted("bounce", COUNTS.flatMap((n): readonly setCase.IPosition[] => [
    { name: `up${n}`, arrives: BEAT / 2, hips: {}, arms: [0, 45] }, { name: `beat${n}`, arrives: BEAT / 2, hips: limbs.legs({ y: -0.054 }), arms: [12, 60] },
  ]), COUNTS.map((n) => seen.moved("hips", `set/up${n}`, `set/beat${n}`, { least: limbs.leg(-0.075), most: limbs.leg(-0.033) }, AXES.up)));
}

/** The hips go to the right on one beat and to the left on the next one. */
function sways(): IStagedCase {
  return planted("sway", COUNTS.map((n): setCase.IPosition => ({
    name: `beat${n}`, arrives: BEAT, hips: limbs.legs({ x: n % 2 === 1 ? -0.054 : 0.054, y: -0.011 }), arms: n % 2 === 1 ? [-8, 45] : [14, 50],
  })), [2, 3, 4].map((n) => seen.moved("hips", `set/beat${n - 1}`, `set/beat${n}`, n % 2 === 0 ? { least: limbs.leg(0.033) } : { most: limbs.leg(-0.033) }, AXES.left)));
}

/** Both feet stay while the hips go through the positions, and then the person stands. */
function planted(name: string, positions: readonly setCase.IPosition[], also: readonly IAutoMovieStagingStatement[]): IStagedCase {
  return setCase(`exercise-dance-${name}`, {
    positions: [...positions, { name: "stood", arrives: 0.5, hips: {}, arms: HANGING }],
    contacts: SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))), balanced: [{ bodies: ["a"], from: "begin", to: null }],
    also,
  });
}

/** A whole turn to the left on the ball of the left foot in two beats, with the right foot drawn up, and the right foot set down on the fourth. `arched`: under the raised right arm. */
function spin(name: string, arched: boolean): IStagedCase {
  const drawn: IAutoMovieMotionPlacing = { frame: onPart("a", "rightFoot"), in: onPart("a"), place: limbs.legs({ x: -0.065, y: -0.591, z: 0.215 }), spread: { distance: 0.04, angle: 20 } };
  /** The hips over the ball of the left foot, facing so many degrees to the left of where they faced. */
  const over = (degrees: number, y: number): IAutoMovieMotionPlacing => ({
    frame: onPart("a"), in: { type: "world" }, place: limbs.metres({ x: 0.09, y: limbs.HIPS + y, z: 0.1 }), facing: degrees, spread: { distance: 0.05, angle: 10 },
  });
  const pads: IAutoMovieFrameReference = onPart("ground", "top");
  const up = { at: { ...limbs.reach(0.207, 1.172, 0.207), fingers: { x: -0.3, y: 1, z: 0 }, palm: AXES.ahead } } as const;
  const round = onSides({ at: { ...limbs.reach(0.207, 0.086, 0.552), fingers: { x: -0.9, y: 0, z: 0.4 }, palm: { x: -0.3, y: 0, z: -0.9 } } });
  const turning: handCase.IStroke["hands"] = arched ? { right: up, left: { at: armAt(15, 60) } } : round;
  return handCase(`exercise-dance-${name}`, {
    back: 0.5,
    strokes: [{ arrives: 0.3 + BEAT, hands: arched ? turning : onSides({ at: { ...limbs.reach(0.948, 0.207, 0.431), fingers: { x: 0.9, y: 0, z: 0.4 }, palm: AXES.ahead } }) }, { arrives: BEAT / 2, lasts: BEAT * 1.5, hands: turning }, { arrives: BEAT, hands: onSides({ at: armAt(10, 40, 0.517) }) }],
    stands: () => [AutoMovieMotionPassage.course({
      id: "set", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: "beat4", to: null }],
      beats: [
        beat("still", 0.3), beat("loads", 0.3, { root: { ...over(-10, -0.04), place: limbs.metres({ x: 0.07, y: limbs.HIPS - 0.04, z: 0.03 }) }, sets: "still" }), beat("beat1", BEAT, { root: over(0, 0.05), named: [drawn] }),
        beat("quarter1", BEAT / 2, { root: over(90, 0.05), named: [drawn] }), beat("beat2", BEAT / 2, { root: over(180, 0.05), named: [drawn] }), beat("quarter3", BEAT / 2, { root: over(-90, 0.05), named: [drawn] }),
        beat("beat3", BEAT / 2, { root: over(0, 0.05), named: [drawn] }), beat("beat4", BEAT, { root: { ...over(0, -0.03), place: limbs.metres({ x: 0, y: limbs.HIPS - 0.03, z: 0 }) } }), beat("stood", 0.4, { root: { ...over(0, 0), place: limbs.metres({ x: 0, y: limbs.HIPS, z: 0 }) } }),
      ],
      contacts: [
        ...FOOT_PARTS.flatMap((part) => [footing(`right${part}`, {}, { from: "begin", to: "loads", sets: null }), footing(`right${part}`, {}, { from: "beat4", to: null, sets: null })]),
        footing("leftHeel", {}, { from: "begin", to: "loads", sets: null }), footing("leftHeel", {}, { from: "beat4", to: null, sets: null }), footing("leftToePads", {}, { from: "begin", to: "loads", sets: null }),
        { ...stanceWay.stays("leftToePads", { from: "loads", to: "beat4", sets: null }, true), a: pads }, footing("leftToePads", {}, { from: "beat4", to: null, sets: null }),
      ],
    })],
    also: [
      ...([["beat1", -1], ["beat2", 1], ["beat3", -1]] as const).map(([when, sign]) => seen.past("rightUpperArm", "leftUpperArm", { x: sign, y: 0, z: 0 }, `set/${when}`, { least: limbs.leg(0.162) })),
      seen.moved("leftToePads", "set/beat1", "set/beat3", { most: limbs.leg(0.043) }), ...["set/beat1", "set/beat2", "set/beat3"].map((when) => seen.past("rightFoot", onPart("ground", "top"), AXES.up, when, { least: limbs.leg(0.13) })),
      ...(arched ? [seen.past("rightPalm", "crown", AXES.up, ["set/beat1", "set/beat3"], { least: limbs.arm(0.052) })] : []),
    ],
  });
}

const COUNTS: readonly number[] = [1, 2, 3, 4];
const SOFT = [5, 45] as const;

/** Seconds of a beat. */
const BEAT: number = 0.5;
