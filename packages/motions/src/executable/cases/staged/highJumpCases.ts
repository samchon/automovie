import { AutoMovieArchetypeHighJump, AutoMovieArchetypeLandingMat } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieStagingStatement } from "@automovie/interface";

import { ZERO } from "../../../internal/statement/ZERO";
import { valuesOf } from "../../../internal/expression/valuesOf";
import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { promised } from "./promised";
import { runWay } from "./runWay";
import { tumbleWay } from "./tumbleWay";

/**
 * High jumps over a bar at a stated height: a run that curves along the bar, one foot that pushes
 * off, the hips backwards over the bar, and the back first on the mat.
 *
 * The bar and the run are in metres of the scene, and the body goes over the bar by lengths of
 * its own. The seconds in the air belong to the height of the bar. All places, degrees and
 * seconds are chosen.
 *
 * The mat is foam of chosen loads, and the body sinks into it by stated depths.
 */
export function highJumpCases(): readonly IStagedCase[] {
  return [flops("sport-high-jump", { bar: 1.4, rises: 0.3, falls: 0.37 }), flops("sport-high-jump-low", { bar: 1.15, rises: 0.22, falls: 0.28 })];
}

interface IFlop {
  /** Metres from the ground to the top of the bar. */
  readonly bar: number;

  /** Seconds from the ground to the bar, and from there to the mat. */
  readonly rises: number;
  readonly falls: number;
}

function flops(name: string, { bar, rises, falls }: IFlop): IStagedCase {
  const run: runWay.IParts = runWay.parts({ steps: RUN, by: "scene" });
  const last: runWay.IStep = RUN.at(-1)!;
  const [x, z, heading] = [last.x!, last.z, last.turn!];
  /** The middle of the bar, and the mat behind it. */
  const over = { x: x - 0.5, z: z + 0.9 };
  const [level, mat] = [onPart("bar", "bar"), onPart("mat", "top")];
  const [begin, ...beats] = run.beats;
  /** The hips on their way from the last foot to the bar. */
  const leaves = (far: number, high: number): IAutoMovieMotionPlacing =>
    tumbleWay.hipsAt({ x: x + far * (over.x - x), z: z + far * (over.z - z) }, limbs.leg(high), heading);
  const lies = (part: string, sinks: number, from: string, along: number, sets: string): AutoMovieMotionPassage.ICourse.IContact => ({
    a: shifted(mat, { y: -sinks, z: limbs.leg(along) }), b: onPart("a", part), hold: LIES, from, to: null, sets,
  });
  const after: readonly AutoMovieMotionPassage.ICourse.IBeat[] = [
    beat("plants", 0.07, { root: leaves(-0.05, 0.94) }),
    // The knee of the free leg and both arms go up with the push.
    beat("takeoff", 0.12, { root: leaves(0.2, 1.05), named: [knee(), ...arms(0.35, 0.5)] }),
    beat("clears", rises, {
      root: tumbleWay.rootAt({ x: 0, z: 0 }, limbs.leg(0.19), undefined, level),
      named: arms(-0.6, 0.1),
      // The body goes on turning until its back is to the bar, and lies back over it.
      turns: tumbleWay.tips("takeoff", "x", 85, -180),
      joints: bent(rises, { "spine.flexion": -15, "chest.flexion": -15, "head.flexion": -15 }, { "UpperLeg.flexion": -10, "LowerLeg.flexion": 80 }),
    }),
    // The hips close and lift the heels over the bar.
    beat("lands", falls, {
      turns: tumbleWay.tips("clears", "x", 110, -180),
      joints: bent(falls, { "spine.flexion": 10, "chest.flexion": 10, "head.flexion": 25 }, { "UpperLeg.flexion": 80, "LowerLeg.flexion": 15 }),
    }),
    beat("seats", 0.25, { joints: bent(0.25, { "head.flexion": 15 }, { "UpperLeg.flexion": 45, "LowerLeg.flexion": 40 }) }),
    beat("rests", 0.5),
  ];
  return companyCase(name, {
    seconds: runWay.lasts({ steps: RUN }) + 0.07 + 0.12 + rises + falls + 0.25 + 0.5 + 0.4,
    persons: [{ id: "a", moves: true }],
    things: () => [
      placeModel({
        declaration: AutoMovieArchetypeHighJump.create({
          location: here(), id: "bar", kind: "highJump", height: bar, uprightDensity: 2, barDensity: 0.3, mass: 20, uprightDiameter: 0.05,
        }, 1),
        at: { x: over.x, y: 0, z: over.z }, fixed: true,
      }),
      placeModel({
        declaration: AutoMovieArchetypeLandingMat.create({ location: here(), id: "mat", kind: "highJump", mass: 450, foam: FOAM }),
        at: { x: over.x - 0.5, y: 0, z: over.z + 2.1 }, fixed: true,
      }),
    ],
    does: () => [
      AutoMovieMotionPassage.course({
        id: "jumps", location: here(), from: STAGE_START, beats: [begin!, ...beats, ...after],
        balanced: [{ bodies: ["a"], from: "begin", to: "leans" }],
        contacts: [
          ...run.contacts, ...run.on("takeoff"),
          lies("upperBack", 0.08, "lands", -0.9, "clears"), lies("seat", 0.12, "seats", -1.4, "lands"),
          lies("headBack", 0.04, "seats", -0.55, "lands"), ...SIDES.map((side) => lies(`${side}Heel`, 0.03, "rests", -2, "seats")),
        ],
      }),
      seen.past("hips", level, AXES.up, "jumps/clears", { least: limbs.leg(0.1) }),
      ...SIDES.map((side): IAutoMovieStagingStatement =>
        promised(`the ${side} foot is in the air`, here(), at("jumps/clears"), { type: "distance", from: onPart("ground", "top"), to: onPart("a", `${side}Sole`), along: AXES.up }, { least: limbs.leg(0.3) })),
      // The back comes down first, with the breast up and the heels in the air.
      ...["clears", "lands"].map((when) => promised(`the breast looks up as it ${when}`, here(), at(`jumps/${when}`), { type: "angle", a: { type: "world" }, axisA: AXES.up, b: onPart("a"), axisB: AXES.ahead }, { most: 60 })),
      ...SIDES.map((side) => seen.past(`${side}Heel`, mat, AXES.up, "jumps/lands", { least: limbs.leg(0.2) })),
      seen.past("hips", level, AXES.ahead, "jumps/rests", { least: limbs.leg(0.5) }),
    ],
  });
}

/** Seven footfalls that gain speed and curve to the right, so that the left side comes to the bar and the right foot pushes off. */
const RUN: readonly [runWay.IStep, ...runWay.IStep[]] = curved([
  [0.8, 0, 0.3, 0.05], [1.1, 0, 0.22, 0.09], [1.3, -8, 0.18, 0.11], [1.35, -18, 0.17, 0.12], [1.35, -28, 0.16, 0.12], [1.3, -37, 0.15, 0.11], [1.1, -45, 0.14, 0.09],
]);

/** Footfalls of stated lengths, each in its own direction, in degrees to the left. */
function curved(rows: readonly (readonly [length: number, turn: number, stands: number, flies: number])[]): readonly [runWay.IStep, ...runWay.IStep[]] {
  const [first, ...others] = rows.map(([, turn, stands, flies], index): runWay.IStep => {
    const gone = (part: (radians: number) => number): number => rows.slice(0, index + 1).reduce((sum, [length, degrees]) => sum + length * part((degrees * Math.PI) / 180), 0);
    return { x: gone(Math.sin), z: gone(Math.cos), turn, stands, flies };
  });
  return [first!, ...others];
}

/** The left foot beside the other knee, which lifts the own one. */
function knee(): IAutoMovieMotionPlacing {
  return { frame: onPart("a", "leftSole"), in: onPart("a"), place: limbs.legs({ x: 0.1, y: -0.5, z: 0.25 }), spread: { distance: 0.08, angle: 45 } };
}

/** Both palms some arms over the chest and ahead of it. */
function arms(up: number, ahead: number): readonly IAutoMovieMotionPlacing[] {
  return SIDES.map((side) => ({
    frame: onPart("a", `${side}Palm`), in: onPart("a", "chest"), place: limbs.arms({ x: outOf(side) * 0.4, y: up, z: ahead }), spread: { distance: 0.08, angle: 45 },
  }));
}

/** Degrees of the trunk, and of both legs alike, that a beat of some seconds comes to. */
function bent(seconds: number, trunk: playRows.IShown, legs: playRows.IShown): AutoMovieMotionPassage.ICourse.IBeat["joints"] {
  const both: playRows.IShown = Object.fromEntries(SIDES.flatMap((side) => Object.entries(legs).map(([joint, degrees]) => [`${side}${joint}`, degrees])));
  return [{ body: "a", pace: { type: "keyed" }, ramp: seconds, keys: [{ before: 0, values: valuesOf("a", { ...trunk, ...both }) }] }];
}

/** Chosen loads on a tenth of a square metre: a person who lies on it sinks in by about 12 cm. */
const FOAM = { area: 0.1, readings: [{ load: 175, depth: 0.12 }, { load: 400, depth: 0.25 }], greatest: 0.5, source: "Chosen, not measured." } as const;

/** What lies on the mat stays at its height and may slide and roll. */
const LIES: IAutoMovieDirections = { x: OPEN, y: ZERO, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN };
