import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { ZERO } from "../../../internal/statement/ZERO";
import { OPEN } from "../../../internal/statement/OPEN";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { outOf } from "../../../internal/whole-body/outOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { armWaves } from "./armWaves";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { liesOnBack } from "./liesOnBack";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { rollWay } from "./rollWay";
import type { IArm } from "../../../internal/whole-body/IArm";
import { bounded } from "../../../internal/statement/bounded";
import { secondsOf } from "./secondsOf";
import { tumbleWay } from "./tumbleWay";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Rolls on the ground: about the own length, from the back to another side, and over the head.
 *
 * All degrees, seconds and shares of the limbs are chosen.
 */
export function floorRollCases(): readonly IStagedCase[] {
  return [
    lying("floor-log-roll-one-half-turn", { turns: [0, 180], x: [0, 0.45], seconds: 1.8, arms: { left: OVER, right: OVER } }, [rollWay.faces("down", "rolls/rested")]),
    lying("floor-log-roll-two-half-turns", { turns: [0, 360], x: [0, 0.9], seconds: 3.2, arms: { left: OVER, right: OVER } }, [rollWay.faces("down", "rolls/on180"), rollWay.faces("up", "rolls/rested")]),
    // One turn that slides a little farther than the skin is long.
    lying("floor-log-roll-to-place", { turns: [0, 360], x: [0, 1], seconds: 3.2, arms: { left: OVER, right: OVER } }, [bodySeen.moved("hips", "rolls/begin", "rolls/rested", { least: limbs.leg(1.022), most: limbs.leg(1.129) }, AXES.left)]),
    turnsOver("supine-to-prone", "left", 180), turnsOver("supine-to-prone-right", "right", 180), turnsOver("supine-to-lateral", "left", 90),
    overHead("forward"), overHead("backward"),
  ];
}

type IArms = Partial<Record<AutoMovieBodySide, IArm>>;

/** From the back, with the arms somewhere, and a rest at the end. */
function lying(name: string, { arms, ...roll }: Pick<rollWay.IRoll, "turns" | "x" | "seconds"> & { readonly arms: IArms }, also: readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(name, {
    seconds: roll.seconds + RESTS, persons: [], things: (person) => [liesOnBack.placed({ id: "a", person, at: ORIGIN })],
    does: () => [
      rollWay.over({ ...roll, id: "rolls", from: STAGE_START, z: 0, rests: RESTS, stays: true }), rollWay.level(["rolls/begin", "rolls/rested"], 25), ...also,
      ...SIDES.flatMap((side) => {
        const arm: IArm | undefined = arms[side];
        // It stays there until the body rests.
        return arm === undefined ? [] : [armWaves(`${side} arm goes away`, STAGE_START, [[arm, roll.seconds / 4], [arm, (3 * roll.seconds) / 4 + RESTS]], [side])];
      }),
    ],
  });
}

/** Over one side onto the front, or only onto that side. The lower arm goes over the head and out of the way. */
function turnsOver(name: string, via: AutoMovieBodySide, degrees: 90 | 180): IStagedCase {
  const [sign, other] = via === "left" ? [1, "right"] as const : [-1, "left"] as const;
  const rested = "rolls/rested";
  return lying(`floor-turn-over-${name}`, { turns: [0, sign * degrees], x: [0, sign * (degrees === 90 ? 0.2 : 0.42)], seconds: degrees === 90 ? 1.2 : 2, arms: { [via]: OVER, ...(degrees === 90 ? { [other]: [70, 40] } : {}) } }, [
    rollWay.onSide(via, `rolls/on${sign * 90}`), degrees === 90 ? rollWay.onSide(via, rested) : rollWay.faces("down", rested),
  ]);
}

/** Where the body is as a region comes down: height of the hips, metres ahead, degrees over ahead, and the seconds since the state before. */
type IState = readonly [name: string, up: number, ahead: number, over: number, seconds: number];
const STATES: readonly [IState, ...IState[]] = [
  ["stands", 0.93, 0, 0, 0], ["tucked", 0.5, 0.1, 55, 0.7], ["pushed", 0.7, 0.34, 115, 0.35], ["over", 0.6, 0.55, 175, 0.3], ["back", 0.33, 0.83, 225, 0.22], ["low", 0.17, 1.02, 262, 0.2], ["seat", 0.13, 1.14, 305, 0.2], ["crouched", 0.42, 1.2, 345, 0.35], ["risen", 0.93, 1.38, 360, 0.7],
];

/** What bears between two states on the way ahead. On the way back it is the other way round. */
const REGIONS: readonly (readonly [part: string, from: string, to: string])[] = [["yoke", "over", "back"], ["upperBack", "back", "low"], ["lowerBack", "low", "seat"], ["seat", "seat", "crouched"]];

/**
 * Out of a crouch over both palms, the rounded back and the seat, and up on both feet. The way back
 * goes through the same places the other way round.
 */
function overHead(way: "forward" | "backward"): IStagedCase {
  const forth: boolean = way === "forward";
  const far: number = STATES.at(-1)![2];
  const states = forth ? STATES : [...STATES].reverse().map(([name, up, ahead, over], index): IState => [name, up, ahead - far, over - 360, index === 0 ? 0 : STATES[STATES.length - index]![4]]);
  const names: readonly string[] = states.map(([name]) => name);
  const [first, last] = [names[0]!, names.at(-1)!];
  const span = (from: string, to: string): Pick<IContact, "from" | "to" | "sets"> => {
    const [begin, end] = forth ? [from, to] : [to, from];
    const before: string | undefined = names[names.indexOf(begin) - 1];
    return { from: begin === first ? "begin" : begin, to: end === last ? null : end, sets: begin === first ? null : before === first || before === undefined ? "begin" : before };
  };
  const z = (ahead: number): number => (forth ? ahead : ahead - far);
  const [ready, ...others] = [beat("ready", READY), ...states.slice(1).map(([name, up, ahead, over, seconds], index) => {
    const from: string = index === 0 ? "ready" : names[index]!;
    return name === last ? beat(name, seconds, { root: tumbleWay.hipsAt({ x: 0, z: ahead }, up), named: [], sets: from })
      : beat(name, seconds, { root: tumbleWay.rootAt({ x: 0, z: ahead }, up, 0.08), turns: tumbleWay.tips(from, "x", over) });
  }), beat("kept", 0.4)];
  const total: number = secondsOf([ready!, ...others]);
  const seconds = (until: string): number => READY + states.slice(1, names.indexOf(until) + 1).reduce((sum, [, , , , arrives]) => sum + arrives, 0);
  const [tucks, opens] = forth ? [seconds("tucked"), seconds("seat")] : [seconds("crouched"), seconds("over")];
  const rolls: IAutoMovieStagingGroup = AutoMovieMotionPassage.course({
    id: "rolls", location: here(), from: STAGE_START, beats: [ready!, ...others], balanced: [{ bodies: ["a"], from: "begin", to: "ready" }, { bodies: ["a"], from: last, to: null }],
    contacts: [
      ...SIDES.flatMap((side) => [
        // The heels are up while the hands bear, and the toes push the body over.
        tumbleWay.part("Heel", side, { x: 0.1 * outOf(side), z: z(0) }, 0, span("stands", "tucked")), tumbleWay.part("ToePads", side, { x: 0.1 * outOf(side), z: z(0) }, 0, span("stands", "pushed")), tumbleWay.sole(side, { x: 0.1 * outOf(side), z: z(far) }, 0, span("crouched", "risen")), tumbleWay.palm(side, { x: 0.24 * outOf(side), z: z(0.42) }, span("tucked", "over"), 0),
      ]),
      ...REGIONS.map(([part, from, to]): IContact => {
        const when = span(from, to);
        return { a: GROUND_TOP, b: onPart("a", part), hold: { ...ROUND, z: { type: "kept", at: at(`rolls/${when.from}`) } }, ...when };
      }),
    ],
  });
  return companyCase(`floor-${way}-roll`, {
    seconds: total, persons: [{ id: "a", moves: true }],
    does: () => [
      rolls, playRows.once("tucks", READY, TUCK, [tucks - READY, opens - tucks, 0.6]),
      bodySeen.past("hips", "crown", AXES.up, "rolls/over", { least: limbs.leg(0.162) }), rollWay.faces("up", "rolls/low"),
      bodySeen.leans("hips", "neck", AXES.up, `rolls/${last}`, { most: 15 }),
    ],
  });
}

const RESTS: number = 0.5;
const READY: number = 0.3;

/** An arm along the head. */
const OVER: IArm = [172, 3];

/** The back rolls about the level across it. */
const ROUND: IAutoMovieDirections = { x: OPEN, y: ZERO, turnX: OPEN, turnY: OPEN, turnZ: bounded(25) };

/** The chin at the breast, a round back and the knees at the body. */
const TUCK: playRows.IShown = {
  "head.flexion": 25, "neck.flexion": 30, "chest.flexion": 25, "spine.flexion": 35, "leftUpperLeg.flexion": 105, "rightUpperLeg.flexion": 105, "leftLowerLeg.flexion": 125, "rightLowerLeg.flexion": 125,
};
