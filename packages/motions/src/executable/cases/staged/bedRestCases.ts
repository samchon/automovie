import { AutoMovieArchetypePlatformBed } from "@automovie/archetypes";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { ZERO } from "../../../internal/statement/ZERO";
import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { GIVES } from "./GIVES";
import { limbs } from "./limbs";
import { partModel } from "./partModel";
import { placeSitter } from "./placeSitter";
import { rollWay } from "./rollWay";
import { setCase } from "./setCase";
import { stanceWay } from "./stanceWay";
import { tilted } from "../../../internal/whole-body/tilted";
import { tumbleWay } from "./tumbleWay";
import { ON_FACE } from "./ON_FACE";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Somebody who sits on the edge of a bed lies down in it on the side, and goes on to the back or to
 * the front, or sits up again.
 *
 * All metres, degrees and seconds are chosen.
 */
export function bedRestCases(): readonly IStagedCase[] {
  return [
    rests("floor-lie-on-surface", 0.6 + ROLLS + 1 + ROLLS + RISES, () => [
      rolls("rolls", at("lies/held"), [-90, 0], [ASIDE, MIDDLE], 1, false), rollWay.level("rolls/rested"), rollWay.faces("up", "rolls/rested"), rolls("returns", at("rolls/end"), [0, -90], [MIDDLE, ASIDE], 0, false), rises(at("returns/end")), ...back(),
    ]),
    rests("floor-lie-on-surface-side", 1.6 + RISES, () => [rises(at("lies/end")), ...back()], 1),
    rests("floor-turn-over-on-surface", 0.6 + ROLLS + 0.5 + 2 * ROLLS + 1, () => [
      rolls("rolls", at("lies/held"), [-90, 0], [ASIDE, MIDDLE], 0.5, false), rolls("turns", at("rolls/end"), [0, 180], [MIDDLE, MIDDLE + 0.12], 1, true), rollWay.onSide("left", "turns/on90"), rollWay.level("turns/rested"), rollWay.faces("down", "turns/rested"),
      bodySeen.past("hips", BED, AXES.left, "turns/rested", { least: limbs.metre(-0.35), most: limbs.metre(0.35) }),
    ]),
  ];
}

/** Metres of the mattress over the ground, and of the bed and the person on it. The person sits on its right edge and looks to `-X`, with the head end to the right. */
const HEIGHT: number = 0.39;
const CENTRE: number = 0.8;
const EDGE: number = 0.47;
const Z: number = 0.1;
const ASIDE: number = 0.62;
const MIDDLE: number = 0.8;

/** Seconds of lying down, of a quarter turn and of sitting up. */
const LIES: number = 1.9;
const ROLLS: number = 0.9;
const RISES: number = 2.2;

const BED: IAutoMovieFrameReference = onPart("bed", "top");

/** Down on the right side, `held` for a while, and then what follows. */
function rests(name: string, seconds: number, does: companyCase.ICompany["does"], stays: number = 0): IStagedCase {
  return companyCase(name, {
    seconds: LIES + seconds, persons: [],
    things: (person) => [
      placeModel({ declaration: partModel("bed", AutoMovieArchetypePlatformBed.part({ kind: "single", height: HEIGHT, mass: 40, thickness: 0.2, squeeze: GIVES.mattress })), at: { x: CENTRE, y: 0, z: 0 }, fixed: true }),
      placeSitter({ id: "a", person, on: { x: EDGE, y: HEIGHT, z: Z }, facing: -90 }),
    ],
    does: () => [lies(stays), rollWay.onSide("right", "lies/aside"), rollWay.level("lies/held", 25), bodySeen.past("hips", "neck", AXES.ahead, "lies/held", { least: limbs.leg(0.377) }), ...does()],
  });
}

/** The trunk goes down toward the head end while both feet come up onto the bed. */
function lies(stays: number): IStagedCase.IStage["statements"][number] {
  const legs = [floorWay.raised("leftFoot", { x: ASIDE - 0.14, y: HEIGHT + 0.24, z: Z + 0.62 }), floorWay.raised("rightFoot", { x: ASIDE - 0.12, y: HEIGHT + 0.08, z: Z + 0.64 })];
  return AutoMovieMotionPassage.course({
    id: "lies", location: here(), from: STAGE_START, balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
    beats: [
      beat("still", 0.3), beat("leans", 0.7, { root: tumbleWay.rootAt({ x: EDGE + 0.03, z: Z + 0.02 }, HEIGHT + 0.12), named: [floorWay.raised("chest", { x: EDGE, y: HEIGHT + 0.3, z: Z - 0.18 })], sets: "still" }),
      beat("aside", 0.9, { root: tumbleWay.rootAt({ x: ASIDE, z: Z + 0.05 }, HEIGHT + 0.17), named: [floorWay.raised("chest", { x: ASIDE, y: HEIGHT + 0.19, z: Z - 0.23 }), ...legs], turns: tumbleWay.tips("leans", "x", -90, -90) }), beat("held", stays + 0.6, { named: legs }),
    ],
    contacts: [
      on("seat", "lies", { from: "begin", to: "aside", sets: null }), ...SIDES.map((side) => stanceWay.placed(side, {}, { from: "begin", to: "leans", sets: null })), props("lies", { from: "leans", to: "aside", sets: "still" }),
      ...["rightHip", "rightRibs"].map((part) => on(part, "lies", { from: "aside", to: "held", sets: "leans" })),
    ],
  });
}

function rolls(id: string, from: IAutoMovieInstantReference, turns: readonly [number, number], x: readonly [number, number], quiet: number, stays: boolean): IAutoMovieStagingGroup {
  return rollWay.over({ id, from, turns, x, z: Z + 0.05, seconds: (ROLLS * Math.abs(turns[1] - turns[0])) / 90, rests: quiet, stays, on: BED });
}

/** The feet go over the edge while the right palm pushes the trunk up, and the person sits as before. */
function rises(from: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  return AutoMovieMotionPassage.course({
    id: "rises", location: here(), from, balanced: [{ bodies: ["a"], from: "sat", to: null }],
    beats: [
      beat("pushes", 0.8, { root: tumbleWay.rootAt({ x: EDGE + 0.05, z: Z + 0.02 }, HEIGHT + 0.13), named: [floorWay.raised("chest", { x: EDGE, y: HEIGHT + 0.3, z: Z - 0.18 })], sets: "begin" }), beat("sat", 0.8, { root: setCase.hipsAt({}), named: [setCase.chestAt({})] }), beat("quiet", 0.6, { root: setCase.hipsAt({}), named: [setCase.chestAt({})] }),
    ],
    contacts: [
      ...["rightHip", "rightRibs"].map((part) => on(part, "rises", { from: "begin", to: "pushes", sets: null })), props("rises", { from: "pushes", to: "sat", sets: "begin" }), on("seat", "rises", { from: "pushes", to: null, sets: "begin" }),
      ...SIDES.map((side) => stanceWay.placed(side, {}, { from: "sat", to: null, sets: "pushes" })),
    ],
  });
}

function back(): IStagedCase.IStage["statements"] {
  return [bodySeen.moved("hips", STAGE_START.id, "rises/quiet", { most: limbs.leg(0.053) }), bodySeen.leans("hips", "neck", AXES.up, "rises/quiet", { most: 15 })];
}

/** A region lies on the mattress. The seat slides over it, and the others stay where they came down. */
function on(part: string, act: string, span: Pick<IContact, "from" | "to" | "sets">): IContact {
  const place: IAutoMovieDirections = part === "seat" ? { ...ON_FACE, turnX: OPEN } : { x: { type: "kept", at: at(`${act}/${span.from}`) }, y: ZERO, z: { type: "kept", at: at(`${act}/${span.from}`) } };
  return { a: BED, b: onPart("a", part), hold: { ...tilted(60), ...place }, ...span };
}

/** The right palm bears the trunk wherever it comes down beside it. */
function props(act: string, span: Pick<IContact, "from" | "to" | "sets">): IContact {
  const kept = { type: "kept", at: at(`${act}/${span.from}`) } as const;
  return { a: BED, b: onPart("a", "rightPalm"), hold: { ...tilted(40), x: kept, y: ZERO, z: kept }, ...span };
}
