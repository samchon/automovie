import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { outOf } from "../../../internal/whole-body/outOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { handAt } from "./handAt";
import { liesOnBack } from "./liesOnBack";
import { limbs } from "./limbs";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { rollWay } from "./rollWay";
import { still } from "../../../internal/expression/still";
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
    lying("floor-log-roll-to-place", { turns: [0, 360], x: [0, 1], seconds: 3.2, arms: { left: OVER, right: OVER } }, [seen.moved("hips", "rolls/begin", "rolls/rested", { least: limbs.leg(1.022), most: limbs.leg(1.129) }, seen.LEFT)]),
    turnsOver("supine-to-prone", "left", 180), turnsOver("supine-to-prone-right", "right", 180), turnsOver("supine-to-lateral", "left", 90),
    overHead("forward"), overHead("backward"),
  ];
}

type IArms = Partial<Record<AutoMovieHumanSide, handAt.IPlace>>;

/** From the back, with the arms somewhere, and a rest at the end. */
function lying(name: string, { arms, ...roll }: Pick<rollWay.IRoll, "turns" | "x" | "seconds"> & { readonly arms: IArms }, also: readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(name, {
    seconds: roll.seconds + RESTS, persons: [], things: (person) => [liesOnBack.placed({ id: "a", person, at: { x: 0, y: 0, z: 0 } })],
    does: () => [
      rollWay.over({ ...roll, id: "rolls", from: STAGE_START, z: 0, rests: RESTS, stays: true }), rollWay.level(["rolls/begin", "rolls/rested"], 25), ...also,
      ...SIDES.flatMap((side) => {
        const place: handAt.IPlace | undefined = arms[side];
        return place === undefined ? [] : [propAct.keeps(`${side} arm goes away`, STAGE_START, propAct.comes(onPart("a", `${side}Palm`), handAt(side, place), roll.seconds / 4, propAct.nearly(35)))];
      }),
    ],
  });
}

/** Over one side onto the front, or only onto that side. The lower arm goes over the head and out of the way. */
function turnsOver(name: string, via: AutoMovieHumanSide, degrees: 90 | 180): IStagedCase {
  const [sign, other] = via === "left" ? [1, "right"] as const : [-1, "left"] as const;
  const rested = "rolls/rested";
  return lying(`floor-turn-over-${name}`, { turns: [0, sign * degrees], x: [0, sign * (degrees === 90 ? 0.2 : 0.42)], seconds: degrees === 90 ? 1.2 : 2, arms: { [via]: OVER, ...(degrees === 90 ? { [other]: armAt(70, 40) } : {}) } }, [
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
  const total: number = [ready!, ...others].reduce((sum, { arrives }) => sum + (typeof arrives === "number" ? arrives : 0), 0);
  const seconds = (until: string): number => READY + states.slice(1, names.indexOf(until) + 1).reduce((sum, [, , , , arrives]) => sum + arrives, 0);
  const [tucks, opens] = forth ? [seconds("tucked"), seconds("seat")] : [seconds("crouched"), seconds("over")];
  const rolls: IAutoMovieStagingGroup = AutoMovieMotionPassage.course({
    id: "rolls", location: here(), from: STAGE_START, beats: [ready!, ...others], balanced: [{ bodies: ["a"], from: "begin", to: "ready" }, { bodies: ["a"], from: last, to: null }],
    contacts: [
      ...SIDES.flatMap((side) => [
        tumbleWay.sole(side, { x: 0.1 * outOf(side), z: z(0) }, 0, span("stands", "pushed")), tumbleWay.sole(side, { x: 0.1 * outOf(side), z: z(far) }, 0, span("crouched", "risen")), tumbleWay.palm(side, { x: 0.24 * outOf(side), z: z(0.42) }, span("tucked", "over"), 0),
      ]),
      ...REGIONS.map(([part, from, to]): IContact => {
        const when = span(from, to);
        return { a: GROUND, b: onPart("a", part), hold: { ...ROUND, z: { type: "kept", at: at(`rolls/${when.from}`) } }, ...when };
      }),
    ],
  });
  return companyCase(`floor-${way}-roll`, {
    seconds: total, persons: [{ id: "a", moves: true }],
    does: () => [
      rolls, playRows("tucks", READY, [[0, still(TUCK)], [tucks - READY, TUCK], [opens - tucks, TUCK], [0.6, still(TUCK)]]),
      seen.past("hips", "crown", seen.UP, "rolls/over", { least: limbs.leg(0.162) }), rollWay.faces("up", "rolls/low"), seen.moved("hips", "rolls/begin", `rolls/${last}`, { least: far - 0.1, most: far + 0.1 }, forth ? AXES.ahead : AXES.back),
      seen.leans("hips", "neck", seen.UP, `rolls/${last}`, { most: 15 }),
    ],
  });
}

const GROUND: IAutoMovieFrameReference = onPart("ground", "top");
const RESTS: number = 0.5;
const READY: number = 0.3;

/** An arm along the head. */
const OVER: handAt.IPlace = { ...limbs.reach(0.276, 1.276, 0.069), fingers: AXES.up, palm: { x: -1, y: 0, z: 0 } };

/** The back rolls about the level across it. */
const ROUND: IAutoMovieDirections = { x: { type: "open" }, y: { type: "held", value: 0 }, turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "bounded", least: -25, most: 25 } };

/** The chin at the breast, a round back and the knees at the body. */
const TUCK: playRows.IShown = {
  "head.flexion": 25, "neck.flexion": 30, "chest.flexion": 25, "spine.flexion": 35, "leftUpperLeg.flexion": 105, "rightUpperLeg.flexion": 105, "leftLowerLeg.flexion": 125, "rightLowerLeg.flexion": 125,
};
