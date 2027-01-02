import { AutoMovieArchetypeExerciseMat } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ZERO } from "../../../internal/statement/ZERO";
import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionFloor } from "../../../templates/locomotion/floor/AutoMovieMotionFloor";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { AXES } from "./AXES";
import { BACK_PARTS } from "../../../internal/whole-body/BACK_PARTS";
import { FOURS } from "./FOURS";
import { GROUND_TOP } from "./GROUND_TOP";
import type { IStagedCase } from "./IStagedCase";
import { beat } from "../../../internal/whole-body/beat";
import { bodySeen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { goesOn } from "./goesOn";
import { legSeen } from "./legSeen";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import { partModel } from "./partModel";
import { rollWay } from "./rollWay";
import { setCase } from "./setCase";
import { tilted } from "../../../internal/whole-body/tilted";
import { outOf } from "../../../internal/whole-body/outOf";
import { spansTime } from "./spansTime";
import { tumbleWay } from "./tumbleWay";
import { HANGING } from "../../../internal/whole-body/HANGING";

type IContact = AutoMovieMotionPassage.ICourse.IContact;

/**
 * Ways down onto the ground and up again: to the back, to the front, to a side, and three ways of
 * sitting there.
 *
 * All lengths, degrees and seconds are chosen.
 */
export function floorCases(): readonly IStagedCase[] {
  return [
    lies("floor-lie-supine", "supine", 1), lies("floor-lie-prone", "prone", 1), lies("floor-lie-still", "supine", 3), onSide(), fromFours(), crawlsDown(), getsUp(), goesDown(), onMat(),
    sits("on-floor", { ...floorWay.sitting(), feet: SIDES.map((side) => floorWay.raised(`${side}Foot`, limbs.legs({ y: 0.086, z: 0.355 }))) }, ["Heel", "Calf"], (when) => SIDES.flatMap((side) => [legSeen.bent(side, when, -5, 20), bodySeen.past(`${side}Foot`, "hips", AXES.ahead, when, { least: limbs.leg(0.753) })])),
    sits("cross-legged", CROSSED, ["Heel"], (when) => [bodySeen.past("leftKnee", "rightKnee", AXES.left, when, { least: limbs.leg(0.431) }), bodySeen.past("rightFoot", "leftFoot", AXES.left, when, { least: limbs.leg(0.108) })]),
    sits("sideways", ASIDE, ["Heel"], (when) => SIDES.flatMap((side) => [bodySeen.past(`${side}Foot`, "hips", AXES.left, when, { most: limbs.leg(-0.054) }), legSeen.bent(side, when, 90, 140)])),
  ];
}

/** Onto the back or the front, and quiet there for some seconds. */
function lies(name: string, way: "supine" | "prone", seconds: number): IStagedCase {
  const down: floorWay.IWay = floorWay[way]();
  const kept = [`set/${way}`, "set/held"] as const;
  const parts: readonly string[] = way === "supine" ? ["seat", "lowerBack", "upperBack", "headBack", "leftHeel", "rightHeel", "leftToePads", "rightToePads"] : ["abdomen", "sternum", "leftToePads", "rightToePads"];
  return setCase(name, {
    positions: [...down.positions, { ...(way === "supine" ? floorWay.lying() : floorWay.flat()), name: "held", arrives: seconds }],
    contacts: [...down.contacts, ...parts.map((part) => down.on(part, null))], balanced: down.balanced,
    also: [
      rollWay.level(kept), rollWay.faces(way === "supine" ? "up" : "down", kept), ...["hips", "chest", "leftFoot", "rightFoot"].map((part) => bodySeen.moved(part, `set/${way}`, kept, { most: 0.03 })),
    ],
  });
}

/** Down on the back, and over to the left side. */
function onSide(): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const shown: IStagedCase = setCase("floor-lie-lateralLeft", {
    positions: down.positions, contacts: [...down.contacts, ...[...BACK_PARTS, "leftHeel", "rightHeel", "leftToePads", "rightToePads"].map((part) => down.on(part, "supine")).filter(spansTime)], balanced: down.balanced,
  });
  return goesOn(shown.name, shown, {
    seconds: 2, does: () => [rollWay.over({ id: "rolls", from: at("set/supine"), turns: [0, 90], x: [0, 0.2], z: -0.5, seconds: 1, rests: 1, stays: true }), rollWay.level(["rolls/on90", "rolls/rested"], 25), rollWay.onSide("left", ["rolls/on90", "rolls/rested"])],
  });
}

/** From hands and knees the hips go down beside the left knee, and the left side after them. The body does not stand up in between. */
function fromFours(): IStagedCase {
  const down: floorWay.IWay = floorWay.fours();
  const shown: IStagedCase = setCase("floor-lie-down-from-all-fours", { positions: down.positions, contacts: [...down.contacts, ...FOURS.map((part) => down.on(part, "fours")).filter(spansTime)], balanced: down.balanced });
  const kept = ["lies/down", "lies/held"] as const;
  return goesOn(shown.name, shown, {
    seconds: 2.4,
    does: () => [
      AutoMovieMotionPassage.course({
        id: "lies", location: here(), from: at("set/fours"), balanced: [],
        beats: [
          beat("sits", 0.8, { root: tumbleWay.rootAt({ x: 0.4, z: -0.02 }, 0.18), named: [floorWay.raised("chest", limbs.legs({ x: 0.301, y: 0.366, z: 0.215 }))], sets: "begin" }),
          // The head stays ahead, so the breast looks to the right.
          beat("down", 0.9, { root: tumbleWay.rootAt({ x: 0.42, z: 0 }, 0.17), named: [floorWay.raised("chest", limbs.legs({ x: 0.452, y: 0.194, z: 0.312 }))], turns: tumbleWay.tips("sits", "x", 90, -90) }), beat("held", 0.8),
        ],
        contacts: [
          ...FOURS.map((part) => ({ ...down.on(part, null), from: "begin", to: "sits", sets: null })),
          rests("leftHip", { from: "sits", to: null, sets: "begin" }, "lies"), rests("leftRibs", { from: "down", to: null, sets: "sits" }, "lies"), floorWay.palm("right", limbs.legs({ x: 0, z: 0.452 }), { from: "down", to: null, sets: "sits" }),
        ],
      }),
      bodySeen.moved("hips", "set/fours", ["set/fours", "lies/sits"], { most: limbs.leg(0.021) }, AXES.up), rollWay.level(kept, 25), rollWay.onSide("left", kept),
    ],
  });
}

/** The palms come to the ground while both shins are still over it, and the knees after them. */
function crawlsDown(): IStagedCase {
  return companyCase("floor-crawl-down", {
    seconds: 3.6, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionFloor.down({ id: "set", location: here(), from: STAGE_START, body: "a", onto: "fours", side: "right", ground: GROUND_TOP, form: AutoMovieMotionFloor.FORM, still: 0.3 }),
      ...SIDES.flatMap((side) => [bodySeen.past(`${side}Palm`, GROUND_TOP, AXES.up, "set/folds", { least: -0.01, most: 0.02 }), bodySeen.past(`${side}Knee`, GROUND_TOP, AXES.up, "set/folds", { least: limbs.metre(0.15) }), bodySeen.past(`${side}Knee`, GROUND_TOP, AXES.up, ["set/fours", null], { least: -0.02, most: 0.03 })]),
      rollWay.faces("down", ["set/fours", null]),
    ],
  });
}

/** From the back the trunk comes up over the seat, both palms push behind it, and the legs lift the body. */
function getsUp(): IStagedCase {
  const down: floorWay.IWay = floorWay.supine();
  const up = rises("sat");
  return setCase("floor-get-up", {
    positions: [...down.positions, { ...floorWay.lying(), name: "held", arrives: 0.8 }, { ...floorWay.sitting(), arms: [60, 5], hands: {}, name: "sat", arrives: 0.9 }, ...up.positions],
    contacts: [
      ...down.contacts, ...["upperBack", "headBack"].map((part) => down.on(part, "held")), down.on("lowerBack", "sat"), down.on("seat", "leans"),
      ...SIDES.flatMap((side) => [down.on(`${side}Heel`, "lifted"), down.on(`${side}ToePads`, null)]), ...up.contacts,
    ],
    balanced: [...(down.balanced ?? []), ...(up.balanced ?? [])], also: [rollWay.level("set/held"), bodySeen.moved("hips", "set/held", "set/stood", { least: limbs.leg(0.753) }, AXES.up), stands("set/stood")],
  });
}

/** Onto the left knee, onto all fours, down over the left hip and onto the back. */
function goesDown(): IStagedCase {
  const [knee, back, side] = [-0.398, -0.946, 0.43] as const;
  const over = { hips: limbs.legs({ x: -0.075 }), arms: HANGING } as const;
  const fours: setCase.IPose = { hips: limbs.legs({ y: -0.473, z: knee }), chest: limbs.legs({ z: knee + 0.323 }), arms: HANGING, hands: onSides.FREE };
  const lying: setCase.IPose = { hips: limbs.legs({ x: side, y: -0.892, z: -0.484 }), chest: limbs.legs({ x: side, z: -0.806 }), arms: HANGING, feet: [floorWay.chestUp(limbs.leg(0.118))] };
  const tucked = (which: AutoMovieBodySide, from: string): readonly IContact[] => [floorWay.tucked(which, limbs.leg(back), { from, to: "hip", sets: null }), floorWay.knee(which, limbs.leg(knee), { from: from === "back" ? "knee" : from, to: "hip", sets: from === "back" ? "back" : null })];
  return setCase("floor-go-down", {
    positions: [
      { ...over, name: "loads", arrives: 0.3 }, { hips: limbs.legs({ x: -0.075, y: -0.032, z: -0.054 }), arms: HANGING, name: "out", arrives: 0.25, feet: [footRaised("left", limbs.legs({ y: 0.065, z: back / 2 }))] }, { hips: limbs.legs({ y: -0.129, z: -0.387 }), arms: HANGING, name: "back", arrives: 0.25 },
      { hips: limbs.legs({ y: -0.473, z: knee }), arms: HANGING, name: "knee", arrives: 0.5 }, { ...fours, name: "palms", arrives: 0.6 }, { ...fours, name: "follows", arrives: 0.3, feet: [footRaised("right", limbs.legs({ y: 0.054, z: back / 2 }))] }, { ...fours, name: "hands", arrives: 0.3 },
      { hips: limbs.legs({ x: side, y: -0.828, z: -0.484 }), chest: limbs.legs({ x: 0.301, z: -0.237 }), arms: HANGING, hands: onSides.FREE, name: "hip", arrives: 0.9 },
      { hips: limbs.legs({ x: side, y: -0.882, z: -0.484 }), chest: limbs.legs({ x: side, z: -0.731 }), arms: [30, 5], name: "rolls", arrives: 0.7, feet: SIDES.map((which) => footRaised(which, limbs.legs({ x: side - 0.032, y: 0.269, z: -0.215 }))) }, { ...lying, name: "lain", arrives: 0.7 }, { ...lying, name: "held", arrives: 1 },
    ],
    contacts: [
      ...FOOT_PARTS.map((part) => footing(`left${part}`, {}, { from: "begin", to: "loads", sets: null })), footing("rightHeel", {}, { from: "begin", to: "knee", sets: null }), footing("rightToePads", {}, { from: "begin", to: "palms", sets: null }),
      ...tucked("left", "back"), ...tucked("right", "hands"), ...SIDES.map((which) => floorWay.palm(which, limbs.legs({ x: 0.194, z: 0.14 }), { from: "palms", to: "hip", sets: "knee" })),
      floorWay.lain("leftHip", { from: "hip", to: "rolls", sets: "hands" }), floorWay.lain("seat", { from: "rolls", to: null, sets: "hip" }), floorWay.lain("lowerBack", { from: "rolls", to: null, sets: "hip" }),
      ...["upperBack", "headBack"].map((part) => floorWay.lain(part, { from: "lain", to: null, sets: "rolls" })), ...SIDES.flatMap((which) => FOOT_PARTS.map((part) => footing(`${which}${part}`, limbs.legs({ x: side, z: 0.022 }), { from: "lain", to: null, sets: null }))),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "loads" }, { bodies: ["a"], from: "knee", to: "palms" }],
    also: [bodySeen.past("rightUpperLeg", "leftUpperLeg", AXES.up, "set/hip", { least: limbs.leg(0.022) }), rollWay.level(["set/lain", "set/held"]), rollWay.faces("up", ["set/lain", "set/held"])],
  });
}

/** The knees and the palms come onto a mat ahead of the feet, and the front of the body lies down on it. */
function onMat(): IStagedCase {
  const [top, middle, palms] = [0.05, 1.3, 1.022] as const;
  /** The level of the mat over the place where the body stood. */
  const MAT: IAutoMovieFrameReference = shifted(onPart("mat", "top"), { z: -middle });
  const kneels = { hips: limbs.legs({ y: -0.419, z: 0.387 }), arms: HANGING } as const;
  const lying: setCase.IPose = { hips: limbs.legs({ y: -0.817, z: 0.624 }), chest: limbs.legs({ z: 0.946 }), arms: HANGING, hands: onSides.FREE, feet: [{ ...floorWay.chestUp(limbs.leg(0.129)), in: MAT }] };
  const kept = ["set/lain", "set/held"] as const;
  return setCase("floor-lie-down-on-mat", {
    beside: () => [placeModel({ declaration: partModel("mat", AutoMovieArchetypeExerciseMat.part({ length: 2.4, width: 1.2, thickness: top, massKg: 6 })), at: { x: 0, y: 0, z: middle }, fixed: true })],
    positions: [
      { name: "crouches", arrives: 0.6, hips: limbs.legs({ y: -0.484, z: 0.022 }), chest: limbs.legs({ z: 0.129 }), arms: [30, 5] }, { ...kneels, name: "knees", arrives: 0.5 }, { ...kneels, chest: limbs.legs({ z: 0.688 }), hands: onSides.FREE, name: "palms", arrives: 0.8 },
      { ...lying, name: "lain", arrives: 1 }, { ...lying, name: "held", arrives: 0.6 },
    ],
    contacts: [
      ...SIDES.flatMap((side) => [
        footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null }), footing(`${side}ToePads`, {}, { from: "begin", to: "crouches", sets: null }), floorWay.tucked(side, 0, { from: "crouches", to: "palms", sets: null }),
        { ...floorWay.knee(side, 0, { from: "knees", to: "palms", sets: "crouches" }), a: shifted(MAT, limbs.legs({ x: 0.097 * outOf(side), z: 0.43 })) }, floorWay.palm(side, limbs.legs({ x: 0.237, z: palms }), { from: "palms", to: "lain", sets: "knees" }, MAT),
      ]),
      ...["abdomen", "sternum"].map((part) => ({ ...floorWay.lain(part, { from: "lain", to: null, sets: "palms" }), a: MAT })),
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "crouches" }],
    also: [rollWay.level(kept), rollWay.faces("down", kept), ...["abdomen", "sternum"].map((part) => bodySeen.past(part, GROUND_TOP, AXES.up, kept, { least: top - 0.01, most: top + 0.02 }))],
  });
}

/** Down on the seat, the legs into their place, quiet there, and up again. */
function sits(name: string, pose: setCase.IPose, legs: readonly string[], shows: (when: string) => readonly IAutoMovieStagingStatement[]): IStagedCase {
  const down: floorWay.IWay = floorWay.seated();
  const up = rises("drawn");
  return setCase(`floor-sit-${name}`, {
    positions: [...down.positions, { ...pose, name: "placed", arrives: 1 }, { ...pose, name: "kept", arrives: 1.2 }, { ...floorWay.sitting(), name: "drawn", arrives: 0.9 }, ...up.positions],
    contacts: [
      ...down.contacts, down.on("seat", "leans"),
      ...SIDES.flatMap((side) => [
        down.on(`${side}ToePads`, "seated"), ...legs.map((part) => rests(`${side}${part}`, { from: "placed", to: "kept", sets: "seated" }, "set")),
        footing(`${side}Heel`, {}, { from: "drawn", to: "lifted", sets: "kept" }), footing(`${side}ToePads`, {}, { from: "drawn", to: null, sets: "kept" }),
      ]),
      ...up.contacts,
    ],
    balanced: [...(down.balanced ?? []), ...(up.balanced ?? [])],
    also: [bodySeen.leans("hips", "neck", AXES.up, ["set/placed", "set/kept"], { most: 30 }), ...shows("set/kept"), stands("set/stood")],
  });
}

/** From the seat with bent knees onto both feet: `leans`, `lifted`, `gathers` and `stood`. The heels come down with the last one. */
function rises(from: string): Pick<floorWay.IWay, "positions" | "contacts" | "balanced"> {
  return {
    positions: [
      { hips: limbs.legs({ y: -0.882, z: SEAT }), chest: limbs.legs({ z: SEAT - 0.215 }), arms: HANGING, hands: onSides.FREE, name: "leans", arrives: 0.5 }, { hips: limbs.legs({ y: -0.71, z: -0.43 }), chest: limbs.legs({ z: -0.538 }), arms: HANGING, hands: onSides.FREE, name: "lifted", arrives: 0.4 },
      { hips: limbs.legs({ y: -0.538, z: -0.215 }), chest: limbs.legs({ z: 0.022 }), arms: [30, 5], name: "gathers", arrives: 0.5 }, { ...setCase.STANDS, name: "stood", arrives: 0.8 }, { ...setCase.STANDS, name: "rests", arrives: 0.3 },
    ],
    contacts: SIDES.flatMap((side) => [floorWay.palm(side, limbs.legs({ x: 0.237, z: SEAT - 0.215 }), { from: "leans", to: "lifted", sets: from }), footing(`${side}Heel`, {}, { from: "stood", to: null, sets: "gathers" })]),
    balanced: [{ bodies: ["a"], from: "gathers", to: null }],
  };
}

/** A part of a limb lies on the ground however it is turned, at the place where it comes down. */
function rests(part: string, span: Pick<IContact, "from" | "to" | "sets">, act: string): IContact {
  const kept = { type: "kept", at: at(`${act}/${span.from}`) } as const;
  const hold: IAutoMovieDirections = part.endsWith("Hip") || part.endsWith("Ribs") ? tilted(60) : { ...OPEN_TURNS };
  return { a: GROUND_TOP, b: onPart("a", part), hold: { ...hold, x: kept, y: ZERO, z: kept }, ...span };
}

function stands(when: string): IAutoMovieStagingStatement {
  return bodySeen.leans("hips", "neck", AXES.up, when, { most: 15 });
}

/** Legs ahead of the feet to where the seat comes down. */
const SEAT: number = -0.538;

const parted = (places: Readonly<Record<string, Readonly<Record<"x" | "y" | "z", number>>>>): readonly IAutoMovieMotionPlacing[] => Object.entries(places).map(([part, place]) => floorWay.raised(part, place));

/** One shank before the other one. */
const CROSSED: setCase.IPose = {
  ...floorWay.sitting(), feet: parted({ leftLowerLeg: { x: 0.33, y: 0.18, z: -0.27 }, rightLowerLeg: { x: -0.33, y: 0.18, z: -0.27 }, leftFoot: { x: -0.12, y: 0.08, z: -0.2 }, rightFoot: { x: 0.12, y: 0.08, z: -0.1 } }),
};

/** Both knees to the left and both feet beside the right hip, the right leg over the left one. */
const ASIDE: setCase.IPose = {
  ...floorWay.sitting(), feet: parted({ leftLowerLeg: { x: 0.29, y: 0.07, z: -0.13 }, rightLowerLeg: { x: 0.02, y: 0.21, z: -0.1 }, leftFoot: { x: -0.12, y: 0.06, z: -0.2 }, rightFoot: { x: -0.35, y: 0.08, z: -0.28 } }),
};
