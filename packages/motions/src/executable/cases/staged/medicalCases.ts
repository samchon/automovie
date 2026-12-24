import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeClinicalMedical, AutoMovieArchetypeWall } from "@automovie/archetypes";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { FEET } from "../../../internal/whole-body/FEET";
import { AXES } from "./AXES";
import { CHEST_START } from "./CHEST_START";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { floorWay } from "./floorWay";
import { footing } from "./footing";
import { goesAlong } from "./goesAlong";
import { goesHome } from "./goesHome";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { pair } from "../../../internal/expression/pair";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { standsUntil } from "./standsUntil";
import { still } from "../../../internal/expression/still";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * Somebody is examined and gets an injection, faints, comes round, and is dragged away.
 *
 * The person `a` examines `b`, who stands before them. All sizes, degrees and seconds are chosen.
 *
 * The stethoscope hangs in the ears by its arms, and its tube follows the head of it. The needle stops at the skin.
 */
export function medicalCases(): readonly IStagedCase[] {
  return [
    feelsPulse("medical-vitals-radialpulse", "leftWrist", 2, true), feelsPulse("medical-vitals-carotidpulse", "leftNeck", 2), feelsPulse("medical-vitals-foreheadhand", "forehead", 2), feelsPulse("medical-vitals-right-pulse", "rightWrist", 1),
    takesTemperature(), listens(), injects(), faints(), slidesDownWall(), slumpsInChair(), comesRound(), drags(),
  ];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const { REFERENCE, create } = AutoMovieArchetypeClinicalMedical;
const { loose } = inHand;
const { nearly, steadies } = propAct;

/** Metres between both, who look at each other. */
const APART: number = 0.6;

interface IExamined {
  readonly seconds: number;
  readonly things?: () => readonly IPlacedModel[];
  readonly does: () => readonly IAutoMovieStagingStatement[];
}

function examined(name: string, { seconds, things, does }: IExamined): IStagedCase {
  return companyCase(name, { seconds, persons: [{ id: "a" }, { id: "b", at: { x: 0, y: 0, z: APART }, facing: 180 }], ...(things === undefined ? {} : { things }), does });
}

function looks(id: string, from: IAutoMovieInstantReference, toward: IAutoMovieFrameReference, lasts: IAutoMovieInstantReference): readonly IAutoMovieStagingStatement[] {
  return [AutoMovieMotionAttention.eyes({ body: "a", id, location: here(), from, toward, arrives: 0.4, lasts })];
}

/** Two fingers on an artery, or the back of the hand on a brow. A wrist is held out for it. */
function feelsPulse(name: string, on: "leftWrist" | "rightWrist" | "leftNeck" | "forehead", stays: number, watch: boolean = false): IStagedCase {
  const [end, offered] = [on === "forehead" ? "rightHandBack" : "rightMiddlePad", on === "leftWrist" ? "left" : on === "rightWrist" ? "right" : null] as const;
  const [place, last] = [onPart("b", on), "feels/end"];
  const clock = onPart("a", "leftWrist");
  return examined(name, {
    seconds: 0.3 + 1.1 + stays + 0.9,
    does: () => [
      ...(offered === null ? [] : [
        propAct.brings("offers", BEGIN, [propAct.comes(onPart("b", `${offered}Palm`), outAt(limbs.arms({ x: offered === "left" ? -0.24 : 0.03, y: -0.23, z: 0.59 }), AXES.down, AXES.back, CHEST_START), 0.7, nearly(20))], at(last)), propAct.passes("takes back", at(last), [goesHome({ person: "b", side: offered, arrives: 0.6 })]),
      ]),
      propAct.shapes("feels with", BEGIN, "right", on === "forehead" ? FINGERS.flat : FINGERS.paired, 0.6, at(last)),
      ...steadies("feels", "right", at(STAGE_START.id, offered === null ? 0.3 : 0.7), { a: place, b: facing(onPart("a", end)), hold: tilted(45) }, 0.7, at("feels/contact", stays)),
      ...looks("looks", BEGIN, place, watch ? at("feels/contact") : at(last)),
      // The beats are counted by a watch on the other arm.
      ...(watch ? [propAct.brings("shows watch", at("feels/begin"), [propAct.comes(clock, outAt(limbs.arms({ x: 0.17, y: -0.02, z: 0.52 }), { x: 0, y: 0.6, z: -0.8 }, AXES.up, CHEST_START), 0.7, nearly(35))], at(last)), propAct.home(at(last), "left", 0.6), ...looks("counts", at("feels/contact"), clock, at(last))] : []),
      seen.apart(onPart("a", end), place, ["feels/contact", last], { most: 0.02 }),
    ],
  });
}

/** A tip whose `+Y` runs back along the instrument to where the hand is. */
function pointed(thing: string, tip: string, grip: string): IAutoMovieFrameReference {
  return { type: "aimed", from: onPart(thing, tip), axis: AXES.up, toward: onPart(thing, grip) };
}

function takesTemperature(): IStagedCase {
  const [tip, mouth] = [pointed("thermometer", "probeTip", "grip"), onPart("b", "mouth")];
  const jaw = (when: number, value: number): AutoMovieMotionPosture.IPlay.IKey => ({ when, values: [{ of: "jawOpen", value }] });
  return examined("medical-vitals-thermometer", {
    seconds: 4.4, things: () => [loose(create({ location: here(), id: "thermometer", kind: "medicalThermometer", ...REFERENCE.medicalThermometer }))],
    does: () => [
      inHand.pinched("thermometer", { site: "grip" }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null), ...looks("looks", BEGIN, mouth, at("holds/end")),
      AutoMovieMotionPosture.play({ id: "parts lips", location: here(), from: at(STAGE_START.id, 0.5), body: "b", pace: { type: "keyed" }, keys: [jaw(0, 0), jaw(0.4, 0.15), jaw(2.2, 0.15), jaw(0.4, 0)] }),
      propAct.leads("nears", BEGIN, tip, [[shifted(mouth, { y: 0.06 }), 0.6]], nearly(35)), propAct.brings("holds", at("nears/arrival0"), [propAct.comes(tip, mouth, 0.3, nearly(35))], 2), propAct.home(at("holds/end"), "right", 0.6),
      seen.apart(tip, mouth, ["holds/brought", "holds/end"], { most: 0.015 }),
    ],
  });
}

/** Soft PVC, 11 millimetres thick with a bore of 5, whose modulus of 10 MPa is chosen. */
const TUBE = { stretch: null, bend: 0.0069, twist: 0.0046, damping: 0.5, source: "Second moment of the ring of 11 and 5 mm with a chosen modulus of 10 MPa" } as const;

/** An ear tip sits in the opening of the ear, wherever the spread of the arms puts it there. */
const IN_EAR: IAutoMovieDirections = { ...propAct.ANYHOW, x: { type: "bounded", least: -0.02, most: 0.02 }, y: { type: "bounded", least: -0.02, most: 0.02 }, z: { type: "bounded", least: -0.02, most: 0.02 } };

/** The ears first, then three places on the chest one after the other, and the ears again. */
function listens(): IStagedCase {
  const chest = onPart("stethoscope", "chestpiece");
  const ears = (id: string, from: IAutoMovieInstantReference) => propAct.presses(id, from, "leftIndexPad", [[onPart("a", "leftEar"), 0.55, 0.25]], { hold: nearly(60) });
  return examined("medical-stethoscope", {
    seconds: 8, things: () => [loose(create({ location: here(), id: "stethoscope", kind: "stethoscope", ...REFERENCE.stethoscope, tube: TUBE }))],
    does: () => [
      ...SIDES.map((side) => propAct.joins(`${side} tip is in the ear`, STAGE_START, { a: onPart("stethoscope", `${side}Earpiece`), b: facing(onPart("a", `${side}Ear`)), hold: IN_EAR }, null)),
      inHand.pinched("stethoscope", { site: "chestGrip" }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null),
      ears("dons", BEGIN), propAct.home(at("dons/end"), "left", 0.5), propAct.presses("listens", at("dons/end"), chest, [[onPart("b", "leftChest"), 0.7, 1.2], [onPart("b", "rightChest"), 0.5, 1.2], [onPart("b", "leftRibs"), 0.5, 1.2]], { hold: nearly(20), clear: 0.03 }),
      propAct.home(at("listens/end"), "right", 0.6), ears("doffs", at("listens/end")), { ...propAct.home(at("doffs/end"), "left", 0.4), id: "left hand goes home again" }, ...looks("looks", at("dons/end"), chest, at("listens/end")),
      ...["leftChest", "rightChest", "leftRibs"].map((site, index) => seen.apart(chest, onPart("b", site), [`listens/contact${index}`, `listens/leave${index}`], { most: 0.012 })),
    ],
  });
}

/** Metres by which the plunger is drawn. */
const DRAWN: number = 0.04;

/** The arm is swabbed with three strokes, the needle comes, and the thumb empties the syringe. */
function injects(): IStagedCase {
  const [arm, tip, pad] = [onPart("b", "leftUpperArmOuter"), pointed("syringe", "needleTip", "barrelGrip"), onPart("syringe", "plungerPad")];
  return examined("medical-injection", {
    seconds: 6.6, things: () => [loose(create({ location: here(), id: "syringe", kind: "syringe", ...REFERENCE.syringe }), [{ of: "plunger", value: DRAWN }])],
    does: () => [
      inHand.pinched("syringe", { site: "barrelGrip", fingers: AXES.left }), propAct.shapes("pinches", STAGE_START, "right", { Index: [40, 50, 30], Middle: [45, 55, 30], Ring: [80, 90, 50], Little: [80, 90, 50] }, 0.2, null), ...looks("looks", BEGIN, arm, at("pushes/end")),
      propAct.shapes("swabs with", BEGIN, "left", FINGERS.paired, 0.5, at("swabs/end")), propAct.home(at("swabs/end"), "left", 0.6),
      propAct.slides({ id: "swabs", from: BEGIN, on: arm, end: onPart("a", "leftIndexPad"), arrives: 0.7, tilt: 50, points: [[0, -0.015], [0, 0.015, 0.2], [0, -0.015, 0.2], [0, 0.015, 0.2], [0, -0.015, 0.2], [0, 0.015, 0.2], [0, -0.015, 0.2]] }),
      propAct.leads("nears", at("swabs/end"), tip, [[shifted(arm, { y: 0.05 }), 0.7]], nearly(20)), propAct.brings("enters", at("nears/arrival0"), [propAct.comes(tip, arm, 0.2, nearly(20))], at("pushes/end")), propAct.home(at("enters/end"), "right", 0.6),
      propAct.drives({ id: "pushes", from: at("nears/begin"), join: { a: pad, b: facing(onPart("a", "rightThumbPad")), hold: tilted(60) }, joint: ["syringe", "plunger"], arrives: 0.6, values: [[DRAWN, at("enters/brought")], [0, 1.5]], lasts: 0.2 }),
      seen.apart(tip, arm, ["enters/brought", "enters/end"], { most: 0.01 }), seen.apart(pad, onPart("syringe", "flange"), "pushes/value0", { least: DRAWN }), seen.moved(pad, "pushes/value0", "pushes/value1", { least: DRAWN - 0.005, most: DRAWN + 0.005 }),
    ],
  });
}

/** Lids shut, the jaw loose and the head to one side. */
const LIMP = { ...pair({ eyeBlink: 1 }), jawOpen: 0.15, "head.abduction": 10 };
const HANGING = [0, 5] as const;

/** Down on the seat and on the back without a hand that catches, and lying there for some seconds. */
function falls(holds: number): Pick<setCase.ISet, "positions" | "contacts" | "balanced"> & { readonly lasts: number } {
  const positions: readonly setCase.IPosition[] = [
    { name: "sways", arrives: 0.5, hips: limbs.legs({ x: 0.02 }), chest: limbs.legs({ x: 0.05, z: -0.02 }), arms: HANGING },
    { name: "crouches", arrives: 0.35, hips: limbs.legs({ y: -0.44, z: -0.13 }), chest: limbs.legs({ z: 0.07 }), arms: HANGING }, { name: "props", arrives: 0.2, hips: limbs.legs({ y: -0.73, z: -0.4 }), chest: limbs.legs({ z: -0.33 }), arms: HANGING },
    { ...floorWay.sitting(), hands: {}, name: "seated", arrives: 0.25 }, { name: "rolls", arrives: 0.4, hips: limbs.legs({ y: -0.9, z: -0.55 }), chest: limbs.legs({ z: -0.79 }), arms: HANGING, feet: [floorWay.chestUp(limbs.leg(0.32))] },
    { ...floorWay.lying(), name: "supine", arrives: 0.4 }, { ...floorWay.lying(), name: "lies", arrives: holds },
  ];
  return {
    positions, balanced: [{ bodies: ["a"], from: "begin", to: "still" }], lasts: setCase.BEGIN + positions.reduce((sum, { arrives }) => sum + arrives, 0),
    contacts: SIDES.map((side) => footing(`${side}Heel`, {}, { from: "begin", to: "still", sets: null })),
  };
}

const LYING: readonly string[] = ["seat", "lowerBack", "upperBack", "headBack"];

function faints(): IStagedCase {
  const { positions, contacts, balanced } = falls(2);
  const way: floorWay.IWay = floorWay.supine();
  return setCase("medical-faint-drop", {
    positions, balanced, contacts: [...contacts, ...[...LYING, ...FEET].map((part) => way.on(part, null))],
    also: [playRows("goes limp", setCase.BEGIN, [[0, still(LIMP)], [0.5, LIMP], [3.6, LIMP]]), seen.moved("sternum", "set/sways", "set/seated", { most: limbs.leg(-0.55) }, seen.UP)],
  });
}

/** The back finds a wall, whose place says how far the hips are from it, and slides down it, while the feet stay ahead. */
function slidesDownWall(): IStagedCase {
  const back: number = -0.42;
  const wall: IAutoMovieFrameReference = outAt({ x: 0, y: 1, z: back - 0.12 }, AXES.ahead, AXES.up);
  const slides: IAutoMovieDirections = { ...tilted(40), x: OPEN, y: { type: "held", value: 0 }, z: OPEN };
  const lying: readonly string[] = ["seat"];
  const sits = { hips: { y: limbs.leg(-0.9), z: back }, chest: { z: back }, arms: HANGING } as const;
  const shown: IStagedCase = setCase("medical-wall-slump", {
    positions: [
      { name: "sways", arrives: 0.5, hips: limbs.legs({ y: -0.03, z: -0.2 }), chest: limbs.legs({ z: -0.33 }), arms: HANGING }, { name: "leans", arrives: 0.4, hips: limbs.legs({ y: -0.15, z: -0.4 }), chest: { z: back }, arms: HANGING },
      { name: "props", arrives: 0.8, hips: { y: limbs.leg(-0.55), z: back }, chest: { z: back }, arms: HANGING }, { ...sits, name: "seated", arrives: 0.7 }, { ...sits, name: "sits", arrives: 2 },
    ],
    contacts: [
      ...FEET.map((part) => footing(part, {}, { from: "begin", to: null, sets: null })), ...lying.map((part) => floorWay.lain(part, { from: "seated", to: null, sets: "props" })), { a: wall, b: onPart("a", "upperBack"), hold: slides, from: "leans", to: null, sets: "sways" },
    ],
    balanced: [{ bodies: ["a"], from: "begin", to: "still" }],
    also: [playRows("goes limp", setCase.BEGIN, [[0, still(LIMP)], [0.5, LIMP], [3.9, LIMP]]), seen.moved("sternum", "set/leans", "set/seated", { most: limbs.leg(-0.55) }, seen.UP)],
  });
  return {
    name: shown.name,
    stage: (person) => {
      const { bodies, declarations = [], ...stage } = shown.stage(person);
      const { body, declaration } = placeModel({ declaration: AutoMovieArchetypeWall.create({ location: here(), id: "wall", kind: "full", height: 2.4, length: 2, thickness: 0.1, mass: 300 }), at: { x: 0, y: 0, z: back - 0.17 }, fixed: true });
      return { ...stage, bodies: [...bodies, body], declarations: [...declarations, declaration] };
    },
  };
}

/** The trunk and the head of a sitter sink ahead and stay there. */
function slumpsInChair(): IStagedCase {
  const slumped = { ...pair({ eyeBlink: 1 }), jawOpen: 0.2, "head.abduction": 8, "head.flexion": 30, "chest.flexion": 30 };
  return seated(companyCase("medical-chair-slump", {
    seconds: 4.2, does: () => [playRows("slumps", 0.8, [[0, still(slumped)], [1.2, slumped], [2, slumped]]), seen.moved("sternum", "slumps/key0", "slumps/key1", { least: limbs.leg(0.09) }, seen.AHEAD), seen.moved("sternum", "slumps/key1", "slumps/key2", { most: limbs.leg(0.01) })],
  }));
}

/** Who has fainted opens the eyes, sits up, gathers the feet and stands. */
function comesRound(): IStagedCase {
  const { positions, contacts, balanced, lasts } = falls(0.5);
  const way: floorWay.IWay = floorWay.supine();
  const drowsy = { ...pair({ eyeSquint: 0.5, browInnerUp: 0.3 }), "head.abduction": 0 };
  const free = { arms: HANGING, hands: {} } as const;
  return setCase("medical-regain-consciousness", {
    positions: [
      ...positions, { ...floorWay.lying(), name: "wakes", arrives: 1.5 }, { ...floorWay.sitting(), hands: {}, name: "sat", arrives: 1.4 }, { ...free, name: "gathered", arrives: 0.5, hips: limbs.legs({ y: -0.77, z: -0.33 }), chest: limbs.legs({ z: 0.02 }) },
      { ...free, name: "squats", arrives: 0.5, hips: limbs.legs({ y: -0.49, z: -0.11 }), chest: limbs.legs({ z: 0.13 }) }, { ...free, name: "stands", arrives: 1.1, hips: {} },
    ],
    contacts: [...contacts, way.on("seat", "sat"), ...["lowerBack", "upperBack", "headBack"].map((part) => way.on(part, "wakes")), ...FEET.map((part) => way.on(part, null))],
    balanced: [...balanced, { bodies: ["a"], from: "stands", to: null }],
    also: [
      playRows("comes round", setCase.BEGIN, [[0, { ...still(LIMP), ...still(drowsy) }], [0.5, { ...still(drowsy), ...LIMP }], [lasts - setCase.BEGIN - 0.5, { ...still(drowsy), ...LIMP }], [1.5, { ...still(LIMP), ...drowsy }], [2.4, { ...still(LIMP), ...drowsy }], [1.1, { ...still(LIMP), ...still(drowsy) }]]),
      seen.moved("sternum", "set/wakes", "set/sat", { least: limbs.leg(0.33) }, seen.UP), seen.moved("sternum", "set/squats", "set/stands", { least: limbs.leg(0.33) }, seen.UP),
    ],
  });
}

/** Both palms under the arms of somebody who leans back, whose heels trail over the ground. */
function drags(): IStagedCase {
  const gait = { way: { z: -1 }, step: 0.3, steps: 6, seconds: 0.6 } as const;
  const trails: IAutoMovieDirections = { ...propAct.ANYHOW, x: OPEN, y: { type: "held", value: 0 }, z: OPEN };
  const face = FACES.strained;
  return companyCase("medical-rescue-drag", {
    seconds: 0.3 + 1.2 + goesAlong.lasts(gait) + 0.5, persons: [{ id: "a", moves: true }, { id: "b", at: { x: 0, y: 0, z: 0.35 }, moves: true }],
    does: () => [
      standsUntil("a", at("drags/begin")), standsUntil("b", at("leans/begin")), goesAlong({ ...gait, id: "drags", from: at("leans/contact", 0.1) }),
      ...SIDES.map((side) => AutoMovieMotionContact.hold({ id: `${side} holds`, location: here(), from: BEGIN, a: onPart("b", `${side}Ribs`), b: facing(onPart("a", `${side}Palm`)), hold: tilted(50), arrives: 0.6, lead: 1, lasts: null, stance: UNSTATED })),
      // The back of the one lies against the breast of the other and goes along with it.
      AutoMovieMotionContact.hold({ id: "leans", location: here(), from: at("left holds/contact"), a: onPart("b", "upperBack"), b: facing(onPart("a", "sternum")), hold: tilted(40), arrives: 0.5, lead: 0, lasts: null, stance: UNSTATED }),
      ...SIDES.map((side) => AutoMovieMotionContact.rest({ id: `${side} heel trails`, location: here(), from: at("leans/begin"), a: onPart("ground", "top"), b: facing(onPart("b", `${side}Heel`)), hold: trails, lasts: null, stance: UNSTATED })),
      playRows("strains", 0.8, [[0, still(face)], [0.5, face]]), seen.moved(onPart("b", "sternum"), "drags/begin", "drags/end", { most: -1.2 }, seen.AHEAD),
    ],
  });
}
