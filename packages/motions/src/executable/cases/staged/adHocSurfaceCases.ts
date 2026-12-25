import { AutoMovieArchetypePlyoBox, AutoMovieArchetypeWall } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";
import { walkWay } from "./walkWay";
import { wayCase } from "./wayCase";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IPosition = setCase.IPosition;
type IMeets = NonNullable<IPosition["meets"]>;

/**
 * What the scene offers to somebody who passes or rests: a gap between two walls, a low wall to
 * perch on and a box for one foot.
 *
 * All places, degrees and seconds are chosen.
 */
export function adHocSurfaceCases(): readonly IStagedCase[] {
  return [
    squeezed(true), squeezed(false),
    perched("braceedge", { meets: SIDES.map(braces) }), perched("elbowsonknees", { meets: SIDES.map((side) => rests(`${side}Elbow`, `${side}Knee`)), ahead: 0.24 }),
    perched("armscrossed", { meets: SIDES.map((side) => rests(`${side}Palm`, `${otherOf(side)}UpperArmOuter`)) }), perched("pockets", { meets: IN_POCKETS }),
    perched("placed", { meets: [braces("left"), rests("rightPalm", "rightKnee")], ahead: 0.12 }),
    perched("edge", { meets: IN_POCKETS, ahead: 0.02, leans: [AXES.ahead, 4] }), perched("casual", { meets: IN_POCKETS, ahead: 0.08, leans: [AXES.ahead, 15] }),
    perched("side-left", { meets: IN_POCKETS, aside: 0.054, leans: [AXES.left, 10] }), perched("side-right", { meets: IN_POCKETS, aside: -0.08, leans: [AXES.left, -15] }),
    perched("ankles-crossed-right", { meets: IN_POCKETS, crosses: "right" }), perched("ankles-crossed-left", { meets: IN_POCKETS, crosses: "left" }), perched("stays", { meets: IN_POCKETS, stays: true }),
    propped("right", true), propped("left", false),
  ];
}

/** Sideways between two walls 36 cm apart, the right shoulder first, with the hands on the chest or beside the body. */
function squeezed(tucked: boolean): IStagedCase {
  const half: number = 0.18;
  const wall = (id: string, x: number) => inHand.lying(AutoMovieArchetypeWall.create({ location: here(), id, kind: "low", height: 1.6, length: 0.5, thickness: 0.3, mass: 600 }), { at: { x, y: 0, z: 0.8 }, facing: 90, fixed: true });
  // Three steps turn the body, and then the right foot leads and the left one closes.
  const steps = walkWay.along({ points: [{ z: 1.6 }], step: 0.4, first: "left", faces: 90, ends: 0, closes: true });
  const goes = wayCase.walks({ steps, by: "scene", seconds: 0.55, still: tucked ? 0.8 : 0.3, arms: tucked ? null : { swings: 0, out: 0.38 } });
  const chest = (side: AutoMovieBodySide) => gripOf({ side, on: onPart("a", `${side}Chest`), fingers: { x: 0.8 * outOf(side), y: 0, z: 0.6 }, before: {}, hold: tilted(35) });
  return wayCase(`surface-pass-tight-space${tucked ? "" : "-arms-down"}`, {
    goes, things: () => [wall("left wall", half + 0.15), wall("right wall", -half - 0.15)],
    also: () => [
      // Between the walls the right shoulder goes ahead of the left one.
      seen.past("rightUpperArm", "leftUpperArm", AXES.ahead, ["goes/land5", "goes/land9"], { least: limbs.leg(0.323) }),
      ...(tucked ? SIDES.flatMap((side) => propAct.steadies(`${side} hand tucks`, side, at(STAGE_START.id, 0.1), propAct.worked(chest(side)), 0.6, goes.ends)) : SIDES.map((side) => seen.past(onPart("a"), `${side}Palm`, AXES.up, ["goes/land3", "goes/land9"], { least: 0 }))),
    ],
  });
}

/** How somebody sits on the edge of the low wall. */
interface IPerch {
  /** What lies on what. */
  readonly meets: IMeets;

  /** Metres by which the chest is ahead of the hips and to the left of them. */
  readonly ahead?: number;
  readonly aside?: number;

  /** Degrees by which the trunk then leans along a direction. */
  readonly leans?: readonly [along: typeof AXES.left, degrees: number];

  /** The foot that crosses over the other one. */
  readonly crosses?: AutoMovieBodySide;

  /** Whether nothing gets the person up. */
  readonly stays?: boolean;
}

/** Down onto the wall behind the person, two seconds there, and up again. */
function perched(name: string, { meets, ahead = 0.02, aside = 0, leans, crosses, stays = false }: IPerch): IStagedCase {
  const seat = { y: -0.03, z: PERCH } as const;
  const sits = { over: seat, hips: {}, chest: limbs.metres({ x: aside, z: ahead }), arms: HANGING, hands: FREE, meets } as const;
  const far: number = crosses === "right" ? 1 : -1;
  const place = { x: crosses === undefined ? 0 : far * 0.22 - (0.09 * outOf(crosses)), z: 0.1 } as const;
  const feet = (side: AutoMovieBodySide): readonly AutoMovieMotionPassage.ICourse.IContact[] => side !== crosses
    ? FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: null, sets: null }))
    : [
      ...FOOT_PARTS.map((part) => footing(`${side}${part}`, {}, { from: "begin", to: "seated", sets: null })),
      stanceWay.placed(side, place, { from: "rested", to: stays ? null : "rise", sets: "seated" }), ...(stays ? [] : [stanceWay.placed(side, {}, { from: "gathered", to: null, sets: "rise" })]),
    ];
  const positions: readonly IPosition[] = [
    { name: "lowers", arrives: 0.4, hips: { y: limbs.metre(-0.07), z: PERCH * 0.6 }, chest: limbs.metres({ z: 0.03 }), arms: [20, 10] },
    { ...sits, name: "contact", arrives: 0.3, meets: [], arms: [20, 10], hands: undefined }, { ...sits, name: "seated", arrives: 0.4 },
    { ...sits, name: "rested", arrives: 0.4 }, { ...sits, name: "rise", arrives: 1.4 },
    ...(stays ? [] : [
      { ...sits, name: "gathered", arrives: 0.3, over: undefined, hips: seat, chest: limbs.metres({ z: 0.04 }), meets: [], arms: [25, 10], hands: undefined } as const, { name: "up", arrives: 0.5, hips: {}, arms: HANGING }, { name: "stood", arrives: 0.4, hips: {}, arms: HANGING },
    ]),
  ];
  return setCase(`surface-perch-${name}`, {
    positions, balanced: [{ bodies: ["a"], from: "begin", to: "still" }, ...(stays ? [] : [{ bodies: ["a"], from: "up", to: null } as const])],
    contacts: [
      ...SIDES.flatMap(feet), { a: onPart("ledge", "seat"), b: onPart("a", "seat"), hold: { ...tilted(50), x: bounded(0.05), y: ZERO, z: bounded(0.14) }, from: "contact", to: stays ? null : "gathered", sets: "lowers" },
    ],
    beside: () => [inHand.lying(AutoMovieArchetypeWall.create({ location: here(), id: "ledge", kind: "low", height: LEDGE, length: 2, thickness: 0.3, mass: 600 }), { at: { x: 0, y: 0, z: -0.3 }, fixed: true })],
    also: [
      seen.past("seat", worldAt({ x: 0, y: LEDGE, z: 0 }), AXES.up, ["set/contact", "set/rise"], { least: -0.03, most: 0.03 }),
      ...meets.map(([end, on]) => promised(`the ${end} rests`, here(), during(at("set/rested"), at("set/rise")), { type: "distance", from: on, to: onPart("a", end) }, { most: 0.04 })),
      ...(leans === undefined ? [] : [leaning(...leans)]),
      ...(crosses === undefined ? [] : [seen.past(`${crosses}Heel`, `${otherOf(crosses)}Heel`, AXES.left, ["set/rested", "set/rise"], far === 1 ? { least: limbs.metre(0.02) } : { most: limbs.metre(-0.02) })]),
    ],
  });
}

/** The line from the hips to the neck is so many degrees out of the upright along a direction. */
function leaning(along: typeof AXES.left, degrees: number): IAutoMovieStagingStatement {
  return promised("the trunk leans", here(), at("set/rested"), { type: "angle", a: { type: "world" }, axisA: along, b: { type: "aimed", from: onPart("a"), axis: AXES.ahead, toward: onPart("a", "neck") }, axisB: AXES.ahead }, { least: 90 - degrees - 6, most: 90 - degrees + 6 });
}

/** One foot goes up on a box ahead of its own hip. The body bends over a forearm on the thigh or stays upright. */
function propped(foot: AutoMovieBodySide, bends: boolean): IStagedCase {
  const stands: AutoMovieBodySide = otherOf(foot);
  const over = { x: 0.07 * outOf(stands), y: -0.02 };
  const rest: Omit<IPosition, "name" | "arrives"> = bends
    ? { hips: { x: over.x / 2, y: -0.07, z: 0.02 }, chest: { x: 0.02 * outOf(foot), z: 0.26 }, arms: HANGING, hands: { [foot]: {} }, meets: [rests(`${foot}Forearm`, `${foot}ThighFront`)] }
    : { hips: { x: over.x / 2, y: -0.02, z: 0.04 }, arms: HANGING };
  const up = [footRaised(foot, { y: BOX + 0.07, z: 0.16 })];
  return setCase(`surface-foot-prop-${foot}${bends ? "" : "-upright"}`, {
    positions: [
      { name: "loads", arrives: 0.4, hips: over, arms: HANGING }, { name: "lifts", arrives: 0.4, hips: over, arms: HANGING, feet: up }, { name: "placed", arrives: 0.3, hips: over, arms: HANGING },
      { ...rest, name: "rest", arrives: 0.5 }, { ...rest, name: "relax", arrives: 2 }, { name: "leaves", arrives: 0.5, hips: over, arms: HANGING },
      { name: "lowers", arrives: 0.35, hips: over, arms: HANGING, feet: up }, { name: "down", arrives: 0.4, hips: over, arms: HANGING }, { name: "stood", arrives: 0.4, hips: {}, arms: HANGING },
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`${stands}${part}`, {}, { from: "begin", to: null, sets: null })),
      ...FOOT_PARTS.flatMap((part) => [
        footing(`${foot}${part}`, {}, { from: "begin", to: "loads", sets: null }), footing(`${foot}${part}`, { y: BOX, z: 0.31 }, { from: "placed", to: "leaves", sets: "lifts" }), footing(`${foot}${part}`, {}, { from: "down", to: null, sets: "lowers" }),
      ]),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: null }],
    beside: () => [inHand.lying(AutoMovieArchetypePlyoBox.create({ location: here(), id: "step", height: BOX, width: 0.7, depth: 0.55, mass: 19 }), { at: { x: 0, y: 0, z: 0.5 }, fixed: true })],
    also: [
      seen.past(`${foot}Sole`, onPart("step", "top"), AXES.up, ["set/placed", "set/relax"], { least: -0.02, most: 0.02 }),
      bends ? seen.apart(`${foot}Forearm`, `${foot}ThighFront`, ["set/rest", "set/relax"], { most: limbs.leg(0.053) }) : seen.past("chest", onPart("a"), AXES.ahead, ["set/rest", "set/relax"], { most: limbs.leg(0.086) }),
    ],
  });
}

/** A part of the skin lies on another one of the same person. */
function rests(end: string, on: string): IMeets[number] {
  return [end, facing(onPart("a", on)), tilted(50)];
}

/** The palm on the top of the wall beside the hips, with the fingers over its edge. */
function braces(side: AutoMovieBodySide): IMeets[number] {
  const place: IAutoMovieFrameReference = worldAt({ x: 0.3 * outOf(side), y: LEDGE, z: -0.2 });
  return [`${side}Palm`, facing(place), tilted(30)];
}


/** The hands go to what they touch. */
const FREE: NonNullable<IPosition["hands"]> = { left: {}, right: {} };
const IN_POCKETS: IMeets = SIDES.map((side) => rests(`${side}Palm`, `${side}PocketFront`));

/** Metres of the top of the low wall and of the box over the ground, and of the hips behind the feet on the wall. */
const LEDGE: number = 0.8;
const BOX: number = 0.3;
const PERCH: number = -0.24;
