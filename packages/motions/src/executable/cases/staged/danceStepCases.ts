import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieBodySide, IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { ALWAYS } from "./ALWAYS";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import type { sized } from "../../../internal/whole-body/sized";
import { onSides } from "./onSides";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";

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
export function stepped(name: string, steps: readonly IStep[]): IStagedCase {
  // A landing closes the support that began on the preceding landing of that same
  // foot. Keep the two current places for the hips and lifts, and the landing
  // order of each foot for the heel and toe contacts emitted below.
  const placed = { left: { x: 0, z: 0 }, right: { x: 0, z: 0 } };
  const landings: Record<AutoMovieBodySide, { index: number; place: sized.IShift }[]> = { left: [], right: [] };
  const positions: setCase.IPosition[] = [];
  const also: IAutoMovieStagingStatement[] = [bodySeen.moved("hips", "set/still", "set/stood", { most: limbs.leg(0.053) })];
  let swings: NonNullable<setCase.IPosition["hands"]> = {};
  steps.forEach(([side, x, z], index) => {
    const other = otherOf(side);
    const support = placed[other];
    const hips = limbs.legs({ x: support.x + 0.065 * outOf(other), y: -0.022, z: support.z });
    // The preceding landing puts the weight over the foot that stays.
    positions.push(index === 0
      ? { name: "loads", arrives: 0.3, hips, arms: SOFT }
      : { name: `beat${index}`, arrives: BEAT * 0.45, hips, arms: SOFT, hands: swings });
    // A repeated step of one foot still starts at its own previous place.
    const from = placed[side];
    const midway = limbs.legs({ x: (from.x + x) / 2, y: 0.054, z: (from.z + z) / 2 });
    positions.push({ name: `passes${index + 1}`, arrives: BEAT * 0.55, hips, arms: SOFT, feet: [footRaised(side, midway)] });
    swings = { [side]: { arm: [-12, 45] }, [other]: { arm: [22, 55] } };
    placed[side] = { x, z };
    landings[side].push({ index, place: limbs.legs(placed[side]) });
    const far = AutoMovieGeometryMath.hypot(x - from.x, z - from.z);
    if (far !== 0) also.push(bodySeen.moved(`${side}Sole`, index === 0 ? "set/still" : `set/beat${index}`, `set/beat${index + 1}`, { least: limbs.leg(far - 0.043), most: limbs.leg(far + 0.043) }));
  });
  positions.push(
    { name: `beat${steps.length}`, arrives: BEAT * 0.45, hips: limbs.legs({ x: 0, y: -0.011 }), arms: SOFT, hands: swings },
    { name: "stood", arrives: 0.5, ...setCase.STANDS },
  );
  return setCase(`exercise-dance-${name}`, {
    positions,
    contacts: SIDES.flatMap((side) => {
      const own = landings[side];
      // A foot leaves on the beat before its own.
      const leaves = (index: number | undefined): string | null => (index === undefined ? null : index === 0 ? "loads" : `beat${index}`);
      return FOOT_PARTS.flatMap((part): readonly IContact[] => [
        footing(`${side}${part}`, {}, { from: "begin", to: leaves(own[0]?.index), sets: null }),
        ...own.map(({ index, place }, order) => footing(`${side}${part}`, place, { from: `beat${index + 1}`, to: leaves(own[order + 1]?.index), sets: null })),
      ]);
    }),
    balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: `beat${steps.length}`, to: null }],
    also,
  });
}

/** The hips sink on every beat and rise between the beats. */
function bounces(): IStagedCase {
  return planted("bounce", COUNTS.flatMap((n): readonly setCase.IPosition[] => [
    { name: `up${n}`, arrives: BEAT / 2, hips: {}, arms: [0, 45] }, { name: `beat${n}`, arrives: BEAT / 2, hips: limbs.legs({ y: -0.054 }), arms: [12, 60] },
  ]), COUNTS.map((n) => bodySeen.moved("hips", `set/up${n}`, `set/beat${n}`, { least: limbs.leg(-0.075), most: limbs.leg(-0.033) }, AXES.up)));
}

/** The hips go to the right on one beat and to the left on the next one. */
function sways(): IStagedCase {
  return planted("sway", COUNTS.map((n): setCase.IPosition => ({
    name: `beat${n}`, arrives: BEAT, hips: limbs.legs({ x: n % 2 === 1 ? -0.054 : 0.054, y: -0.011 }), arms: n % 2 === 1 ? [-8, 45] : [14, 50],
  })), [2, 3, 4].map((n) => bodySeen.moved("hips", `set/beat${n - 1}`, `set/beat${n}`, n % 2 === 0 ? { least: limbs.leg(0.033) } : { most: limbs.leg(-0.033) }, AXES.left)));
}

/** Both feet stay while the hips go through the positions, and then the person stands. */
function planted(name: string, positions: readonly setCase.IPosition[], also: readonly IAutoMovieStagingStatement[]): IStagedCase {
  return setCase(`exercise-dance-${name}`, {
    positions: [...positions, { name: "stood", arrives: 0.5, ...setCase.STANDS }],
    contacts: SIDES.flatMap((side) => FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))), balanced: ALWAYS,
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
  const up = { at: { ...limbs.reach(0.207, 1.172, 0.207), fingers: { x: -0.3, y: 1, z: 0 }, palm: AXES.ahead } } as const;
  const round = onSides({ at: { ...limbs.reach(0.207, 0.086, 0.552), fingers: { x: -0.9, y: 0, z: 0.4 }, palm: { x: -0.3, y: 0, z: -0.9 } } });
  const turning: handCase.IStroke["hands"] = arched ? { right: up, left: { arm: [15, 60] } } : round;
  return handCase(`exercise-dance-${name}`, {
    back: 0.5,
    strokes: [{ arrives: 0.3 + BEAT, hands: arched ? turning : onSides({ at: { ...limbs.reach(0.948, 0.207, 0.431), fingers: { x: 0.9, y: 0, z: 0.4 }, palm: AXES.ahead } }) }, { arrives: BEAT / 2, lasts: BEAT * 1.5, hands: turning }, { arrives: BEAT, hands: onSides({ arm: [10, 40, 11] }) }],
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
        { ...stanceWay.stays("leftToePads", { from: "loads", to: "beat4", sets: null }, true), a: GROUND_TOP }, footing("leftToePads", {}, { from: "beat4", to: null, sets: null }),
      ],
    })],
    also: [
      ...([["beat1", -1], ["beat2", 1], ["beat3", -1]] as const).map(([when, sign]) => bodySeen.past("rightUpperArm", "leftUpperArm", { x: sign, y: 0, z: 0 }, `set/${when}`, { least: limbs.leg(0.162) })),
      bodySeen.moved("leftToePads", "set/beat1", "set/beat3", { most: limbs.leg(0.043) }), ...["set/beat1", "set/beat2", "set/beat3"].map((when) => bodySeen.past("rightFoot", GROUND_TOP, AXES.up, when, { least: limbs.leg(0.13) })),
      ...(arched ? [bodySeen.past("rightPalm", "crown", AXES.up, ["set/beat1", "set/beat3"], { least: limbs.arm(0.052) })] : []),
    ],
  });
}

const COUNTS: readonly number[] = [1, 2, 3, 4];
const SOFT = [5, 45] as const;

/** Seconds of a beat. */
const BEAT: number = 0.5;
