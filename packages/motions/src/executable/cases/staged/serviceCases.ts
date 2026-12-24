import {
  AutoMovieArchetypeBag, AutoMovieArchetypeBarHospitality, AutoMovieArchetypeDrinkware, AutoMovieArchetypePaper, AutoMovieArchetypePaymentHardware, AutoMovieArchetypePourVessel, AutoMovieArchetypeRetailCheckout, AutoMovieArchetypeServingTray,
} from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { IAutoMovieMotionJoin } from "../../../primitives/act/IAutoMovieMotionJoin";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { otherOf } from "../../../internal/whole-body/otherOf";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { goesAlong } from "./goesAlong";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { propAct } from "./propAct";
import { standsUntil } from "./standsUntil";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { upright } from "./upright";
import { workBench } from "./workBench";

/**
 * Goods are scanned and bagged, a card and a code pay, a receipt is torn off, a tray serves a table, and drinks are shaken, tamped and poured.
 *
 * All metres, degrees and seconds are chosen.
 *
 * The receipt is stiff along its short way out of the slot. What the vessels hold is none of the bodies: their tilt says it.
 */
export function serviceCases(): readonly IStagedCase[] {
  return [scansOnGlass(), scansWithGun(), taps(), insertsChip(), swipes(), enters(), tears(), serves("service-tray-high-right", "right", "high"), serves("service-tray-high", "left", "high"), serves("service-tray-low-clear", "left", "low"), shakes(), tamps(), steams()];
}

const { TOP } = workBench;
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const ROUND = { digits: ["Thumb", "Index", "Middle", "Ring"], open: "rounded" } as const;
const { loose, lying } = inHand;
const { SQUARE, nearly, steadies, within } = propAct;

/** A hand round an upright body, some metres over its foot. */
function roundBody(thing: string, side: AutoMovieHumanSide, up: number, radius: number): IAutoMovieMotionJoin {
  return barGrip.join(side, { on: upright(shifted(onPart(thing), { y: up }), side), radius, hold: "firm" });
}

/** Radius of a bottle of half a litre. */
const BOTTLE: number = 0.0325;

function bottle(id: string, place: IAutoMovieVector3): IPlacedModel {
  return lying(AutoMovieArchetypeDrinkware.create({ location: here(), id, kind: "waterBottle", wall: 0.001, height: 0.22, diameter: 2 * BOTTLE, neckDiameter: 0.028, neckHeight: 0.03, mass: 0.023 }, 1), { at: place });
}

/** Two bottles go from the belt over the glass, one hand to the other, and into a tote. */
function scansOnGlass(): IStagedCase {
  const counter = AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter;
  const height: number = counter.height;
  const goods = [["water", { x: -0.3, y: height, z: 0.42 }, 0.09], ["juice", { x: -0.42, y: height, z: 0.42 }, -0.09]] as const;
  // The code on the side of the bottle looks down into the glass, and the cap points ahead.
  const swept = (x: number, turned: number): IAutoMovieFrameReference => shifted(outAt({ x, y: height + 0.06, z: 0.34 }, AXES.ahead, AXES.up), undefined, turnedBy("y", turned));
  const scans = (name: string, place: IAutoMovieVector3, slot: number, from: IAutoMovieInstantReference): readonly IAutoMovieStagingStatement[] => {
    const [takes, hands, bags] = [`takes ${name}`, `gives ${name}`, `bags ${name}`];
    return [
      propAct.takes({ id: takes, from, thing: name, grip: roundBody(name, "right", 0.08, BOTTLE), lies: worldAt(place), arrives: 0.7, closes: ROUND, holds: at(`${hands}/lifts`, 0.1) }),
      propAct.leads(`sweeps ${name}`, at(`${takes}/end`), onPart(name), [[swept(-0.08, 0), 0.6], [swept(0.12, 15), 0.5], [worldAt({ x: 0.1, y: height + 0.2, z: 0.35 }), 0.4]], within(20)),
      // The other hand has the neck before the first one lets go.
      propAct.takes({ id: hands, from: at(`sweeps ${name}/arrival1`), thing: name, grip: roundBody(name, "left", 0.17, 0.02), lies: null, arrives: 0.45, loads: 0.1, closes: { ...ROUND, side: "left" }, holds: at(`${bags}/leaves`) }),
      propAct.puts({ id: bags, from: at(`${hands}/end`), thing: name, on: shifted(onPart("tote", "inside"), { x: slot }), hold: nearly(10), arrives: 0.8, clear: 0.33, returns: { side: "left", arrives: 0.4 } }), propAct.home(at(`${hands}/end`), "right", 0.4),
      seen.moved(onPart(name), `sweeps ${name}/arrival0`, `sweeps ${name}/arrival1`, { least: 0.18 }, seen.LEFT), seen.apart(onPart(name), onPart("tote", "inside"), `${bags}/end`, { most: 0.12 }),
    ].map((statement, index) => (index === 4 ? { ...statement, id: `right hand leaves ${name}` } : statement));
  };
  return companyCase("service-flatbed-scan", {
    seconds: 9.4,
    things: () => [
      lying(AutoMovieArchetypeRetailCheckout.create({ location: here(), id: "counter", kind: "checkoutCounter", ...counter }), { at: { x: -0.3, y: 0, z: 0.6 }, fixed: true }),
      lying(AutoMovieArchetypeBag.create({ location: here(), id: "tote", kind: "tote", width: 0.34, height: 0.32, depth: 0.16, handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, mass: 0.6 }), { at: { x: 0.42, y: height, z: 0.45 }, fixed: true }),
      ...goods.map(([name, place]) => bottle(name, place)),
    ],
    does: () => [...scans(...goods[0], BEGIN), ...scans(...goods[1], at("bags water/end"))],
  });
}

/** A scanner is taken, aimed at a bottle, its trigger drawn, and put back. */
function scansWithGun(): IStagedCase {
  const rest = { x: -0.25, z: 0.5 } as const;
  const gun = AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner;
  const [glass, trigger] = [onPart("scanner", "scanWindow"), onPart("scanner", "triggerPush")];
  return companyCase("service-handheld-scan", {
    seconds: 4.6, boxes: [workBench()], things: () => [bottle("water", workBench.place(0.1, 0.6)), lying(AutoMovieArchetypeRetailCheckout.create({ location: here(), id: "scanner", kind: "barcodeScanner", ...gun }), { at: workBench.place(rest.x, rest.z) })],
    does: () => [
      propAct.takes({ id: "takes", from: BEGIN, thing: "scanner", grip: roundBody("scanner", "right", 0.06, 0.015), lies: workBench.spot(rest.x, rest.z), arrives: 0.7, closes: { digits: ["Thumb", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("puts/leaves") }),
      // The window looks at the bottle from its right.
      propAct.brings("aims", at("takes/end"), [propAct.comes(onPart("scanner"), outAt({ x: -0.16, y: TOP + 0.02, z: 0.58 }, AXES.up, AXES.left), 0.5, within(8))], at("draws/end")),
      propAct.drives({ id: "draws", from: at("aims/brought", -0.2), join: { a: trigger, b: facing(onPart("a", "rightIndexPad")), hold: tilted(60) }, joint: ["scanner", "trigger"], arrives: 0.2, values: [[gun.triggerTravel, 0.1], [gun.triggerTravel, 0.2], [0, 0.1]], lasts: 0.05 }),
      propAct.puts({ id: "puts", from: at("aims/end"), thing: "scanner", on: workBench.spot(rest.x, rest.z), arrives: 0.6 }),
      seen.apart(onPart("a", "rightIndexPad"), trigger, "draws/value0", { most: 0.015 }), seen.past(onPart("water"), glass, seen.LEFT, "draws/value0", { least: 0.05, most: 0.25 }), seen.moved(onPart("scanner"), "takes/contact", "puts/end", { most: 0.01 }),
    ],
  });
}

const { paymentCard, cardTerminal } = AutoMovieArchetypePaymentHardware.REFERENCE;

/** A card terminal on the bench with its keys toward the person. */
function terminal(): IPlacedModel {
  return lying(AutoMovieArchetypePaymentHardware.create({ location: here(), id: "terminal", kind: "cardTerminal", ...cardTerminal }), { at: workBench.place(-0.12, 0.5), facing: 180, fixed: true });
}

/** A card in the right hand does something at the terminal and goes home with the hand. */
function pays(name: string, seconds: number, last: string, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase {
  return companyCase(`service-card-${name}`, {
    seconds, boxes: [workBench()], things: () => [terminal(), loose(AutoMovieArchetypePaymentHardware.create({ location: here(), id: "card", kind: "paymentCard", ...paymentCard }))],
    does: () => [inHand.pinched("card", { site: "grip" }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null), ...does(), propAct.home(at(last), "right", 0.6)],
  });
}

/** Before a slot or a face of the terminal, some metres out of it and along it, with the end of the card toward it. */
function before(site: string, out: number, along: number = 0): IAutoMovieFrameReference {
  return facing(shifted(onPart("terminal", site), { x: along, y: out }));
}

function taps(): IStagedCase {
  const [face, zone] = [onPart("card", "tapFace"), onPart("terminal", "tapZone")];
  return pays("tap", 2.6, "taps/end", () => [propAct.brings("taps", BEGIN, [propAct.comes(face, before("tapZone", 0.015), 0.7, nearly(15))], 0.6), seen.apart(face, zone, ["taps/brought", "taps/end"], { least: 0.008, most: 0.022 })]);
}

function insertsChip(): IStagedCase {
  const [chip, inside] = [onPart("card", "chipEnd"), before("chipMouth", -0.012)];
  return pays("chip", 3.8, "pays/arrival3", () => [
    propAct.leads("pays", BEGIN, chip, [[before("chipMouth", 0.02), 0.7], [inside, 0.35], [inside, 0.8], [before("chipMouth", 0.02), 0.35]], nearly(5)), seen.apart(chip, onPart("terminal", "chipMouth"), "pays/arrival0", { least: 0.015 }),
    seen.moved(chip, "pays/arrival0", "pays/arrival1", { least: 0.025 }, seen.AHEAD), seen.moved(chip, "pays/arrival2", "pays/arrival3", { most: -0.025 }, seen.AHEAD),
  ]);
}

function swipes(): IStagedCase {
  const stripe = onPart("card", "magstripe");
  return pays("swipe", 2.4, "swipes/arrival1", () => [propAct.leads("swipes", BEGIN, stripe, [[before("swipeMouth", 0, -0.08), 0.7], [before("swipeMouth", 0, 0.08), 0.4]], nearly(8)), seen.moved(stripe, "swipes/arrival0", "swipes/arrival1", { least: 0.15 })]);
}

/** Four digits and the last key are pressed under the other hand. */
function enters(): IStagedCase {
  const keys = ["pin2", "pin5", "pin8", "pin0", "pinEnter"] as const;
  const [first, ...others] = keys.map((key, index): propAct.IPressed => [onPart("terminal", key), index === 0 ? 0.7 : 0.14, 0.08]);
  const shield = onPart("a", "leftPalm");
  return companyCase("service-pin-entry", {
    seconds: 3.2, boxes: [workBench()], things: () => [terminal()],
    does: () => [
      propAct.shapes("points", BEGIN, "right", FINGERS.one, 0.4, at("types/end")), propAct.presses("types", BEGIN, "rightIndexTip", [first!, ...others], { clear: 0.012, hold: nearly(50) }), propAct.home(at("types/end")),
      propAct.shapes("flat", BEGIN, "left", FINGERS.flat, 0.4, at("shields/end")), propAct.brings("shields", BEGIN, [propAct.comes(shield, outAt({ x: -0.06, y: TOP + 0.16, z: 0.48 }, AXES.down, AXES.right), 0.6, nearly(25))], at("types/end")), propAct.home(at("shields/end"), "left"),
      ...keys.map((key, index) => seen.apart("rightIndexTip", onPart("terminal", key), `types/contact${index}`, { most: 0.004 })), seen.past(shield, onPart("terminal", "pin5"), seen.UP, ["types/contact0", "types/end"], { least: 0.08 }),
    ],
  });
}

/** The strip stands in the slot, is torn off upward and offered. */
function tears(): IStagedCase {
  const [strip, grip] = [onPart("receipt"), onPart("receipt", "grip")];
  const stands = (up: number): IAutoMovieFrameReference => shifted(onPart("terminal", "receiptMouth"), { y: 0.06 + up }, turnedBy("x", 90));
  return companyCase("service-tear-receipt", {
    seconds: 3, boxes: [workBench()], things: () => [terminal(), loose(AutoMovieArchetypePaper.create({ location: here(), id: "receipt", format: "sheet", width: 0.057, length: 0.12, thickness: 0.0001, mass: 0.0005 }))],
    does: () => [
      inHand.holds("receipt", { a: strip, b: stands(0) }, at("takes/lifts")), propAct.takes({ id: "takes", from: BEGIN, thing: "receipt", grip: gripOf({ on: grip }), lies: null, arrives: 0.7, loads: 0.1 }),
      propAct.leads("tears", at("takes/end"), strip, [[stands(0.08), 0.15]], within(20)), propAct.keeps("offers", at("tears/arrival0"), propAct.comes(grip, outAt({ x: -0.05, y: 1.15, z: 0.5 }, { x: 0, y: 0.707, z: -0.707 }, { x: 0, y: -0.707, z: -0.707 }), 0.6, within(30))),
      seen.moved(grip, "takes/contact", "tears/arrival0", { least: 0.05 }, seen.UP),
    ],
  });
}

/** Where the palm under a tray is, from the breastbone, whose `+X` looks to the right, `+Y` ahead and `+Z` up: beside the shoulder or before the hip. */
const CARRY = { high: { x: 0.32, y: 0.12, z: 0.2 }, low: { x: 0.24, y: 0.28, z: -0.2 } } as const;

/** A tray is carried level to a table, and the other hand puts its glass there or an empty glass on it. */
function serves(name: string, side: AutoMovieHumanSide, height: keyof typeof CARRY): IStagedCase {
  const [out, other, high] = [outOf(side), otherOf(side), 0.74];
  const gait = { step: 0.5, steps: 5, seconds: 0.55 } as const;
  const { x, y, z } = CARRY[height];
  const spot: IAutoMovieVector3 = { x: -0.2 * out, y: high, z: 2.52 };
  const [onTray, onTable, stands] = [onPart("tray", "rest"), worldAt(spot), height === "high"];
  const palm = onPart("a", `${side}Palm`);
  // The fingers look out to the side.
  const level: IAutoMovieFrameReference = outAt({ x: -out * x, y, z }, AXES.ahead, { x: -out, y: 0, z: 0 }, onPart("a", "sternum"));
  const glass = AutoMovieArchetypeDrinkware.create({ location: here(), id: "glass", kind: "glass", wall: 0.003, height: 0.12, diameter: 0.075, mass: 0.23 }, 1);
  return companyCase(name, {
    seconds: 0.3 + 0.8 + goesAlong.lasts(gait) + 3.2, persons: [{ id: "a", moves: true }], boxes: [tableAt({ x: 0, y: high, z: 2.75 }, { x: 0.6, z: 0.3175 })],
    things: () => [loose(AutoMovieArchetypeServingTray.create({ location: here(), id: "tray", model: "grilltider", mass: 0.6, wall: 0.004 })), stands ? loose(glass) : lying(glass, { at: spot })],
    does: () => [
      inHand.holds("tray", { a: onPart("tray", "push"), b: facing(palm) }), propAct.shapes("bears", STAGE_START, side, FINGERS.eased, 0.2, null), propAct.keeps("carries", BEGIN, propAct.comes(palm, level, 0.8, within(5))),
      standsUntil("a", at("walks/begin")), goesAlong({ ...gait, id: "walks", from: at("carries/arrival"), carries: ["tray", ...(stands ? ["glass"] : [])] }), ...(stands ? [inHand.holds("glass", { a: onPart("glass"), b: onTray }, at("takes/lifts"))] : []),
      propAct.takes({ id: "takes", from: at("walks/end"), thing: "glass", grip: roundBody("glass", other, 0.06, 0.0375), lies: stands ? null : onTable, arrives: 0.7, closes: { ...ROUND, side: other }, holds: at("puts/leaves") }),
      propAct.puts({ id: "puts", from: at("takes/end"), thing: "glass", on: stands ? onTable : onTray, arrives: 0.8, clear: 0.05, returns: null }),
      seen.moved(onPart("a"), "walks/begin", "walks/end", { least: limbs.leg(2.044) }, seen.AHEAD), seen.past(onPart("tray", "leftGrip"), onPart("tray", "rightHandle"), seen.UP, ["carries/arrival", "puts/end"], { least: -0.04, most: 0.04 }),
      stands ? seen.past(onPart("tray", "push"), `${side}ShoulderTop`, side === "left" ? seen.LEFT : { x: -1, y: 0, z: 0 }, "walks/end", { least: 0.03 }) : seen.past(`${side}ShoulderTop`, onPart("tray", "push"), seen.UP, "walks/end", { least: 0.15 }),
      seen.apart(onPart("glass"), stands ? onTable : onTray, "puts/end", { most: 0.02 }),
    ],
  });
}

const CUP = { x: 0.12, z: 0.46 } as const;
const STAND = { x: -0.15, z: 0.46 } as const;

function cup(): IPlacedModel {
  return lying(AutoMovieArchetypePourVessel.create({ location: here(), id: "cup", kind: "cup" }, 1), { at: workBench.place(CUP.x, CUP.z), fixed: true });
}

/** A lip over the cup, tipped to the left and set upright again: the act `pours`. */
function pours(from: IAutoMovieInstantReference, lip: IAutoMovieFrameReference, tips: AutoMovieMotionHandling.IPour.ITurns): readonly IAutoMovieStagingStatement[] {
  const mouth: IAutoMovieFrameReference = shifted(onPart("cup", "mouth"), undefined, turnedBy("y", 90));
  return [
    AutoMovieMotionHandling.pour({ id: "pours", location: here(), from, lip, mouth, gap: 0.05, upright: SQUARE, tipped: { ...SQUARE, ...tips }, times: { approach: 0.6, tip: 0.6, flow: 1, right: 0.5 }, stance: UNSTATED }),
    seen.past(lip, onPart("cup", "mouth"), seen.UP, ["pours/over", "pours/end"], { least: 0.03, most: 0.08 }),
  ];
}

/** The tin is shaken in both hands beside the shoulder, uncapped and poured. */
function shakes(): IStagedCase {
  const { REFERENCE, create } = AutoMovieArchetypeBarHospitality;
  const [tin, cap, rest] = [onPart("shaker"), onPart("cap"), workBench.spot(STAND.x, STAND.z)];
  // The tin leans to the left and goes away from the shoulder and back.
  const held = (y: number, z: number): IAutoMovieFrameReference => outAt({ x: -0.12, y: 1.32 + y, z: 0.3 + z }, { x: 0.6, y: 0.8, z: 0 }, AXES.ahead);
  return companyCase("service-cocktail-shake", {
    seconds: 10.4, boxes: [workBench()],
    things: () => [cup(), lying(create({ location: here(), id: "shaker", kind: "cocktailShaker", ...REFERENCE.cocktailShaker }), { at: workBench.place(STAND.x, STAND.z) }), loose(create({ location: here(), id: "cap", kind: "shakerCap", ...REFERENCE.shakerCap }))],
    does: () => [
      inHand.holds("cap", { a: onPart("cap", "seat"), b: onPart("shaker", "capSeat") }, at("uncaps/begin")),
      propAct.takes({ id: "takes", from: BEGIN, thing: "shaker", grip: roundBody("shaker", "right", 0.07, 0.04), lies: rest, arrives: 0.7, closes: ROUND, holds: at("puts/leaves") }),
      propAct.takes({ id: "caps", from: BEGIN, thing: "cap", grip: gripOf({ side: "left", on: onPart("cap", "grip"), before: { y: 0.03, z: 0.05 } }), lies: null, arrives: 0.75, closes: { side: "left", digits: ["Thumb", "Index", "Middle", "Ring"], open: "cupped" }, holds: at("lays/leaves") }),
      propAct.leads("raises", at("takes/end"), tin, [[held(0, 0), 0.6]], within(15)), propAct.rounds({ id: "shakes", from: at("raises/arrival0"), end: tin, places: [[held(0.03, 0.09), 0.25], [held(-0.03, -0.09), 0.75], [held(0, 0), 1]], count: 7, seconds: 2 / 7, hold: within(15) }),
      propAct.brings("steadies", at("shakes/end"), [propAct.comes(tin, worldAt({ x: -0.12, y: 1.15, z: 0.34 }), 0.4, within(8))], at("uncaps/arrival0")),
      propAct.leads("uncaps", at("steadies/brought"), cap, [[shifted(tin, { x: 0.02, y: 0.3 }), 0.3]], within(25)), propAct.puts({ id: "lays", from: at("uncaps/arrival0"), thing: "cap", on: workBench.spot(0.3, 0.4), arrives: 0.6, returns: { side: "left" } }),
      ...pours(at("uncaps/arrival0"), onPart("shaker", "mouth"), { turnX: { type: "held", value: 100 } }), propAct.puts({ id: "puts", from: at("pours/end"), thing: "shaker", on: rest, arrives: 0.6 }),
      seen.apart(onPart("cap", "grip"), onPart("shaker", "capSeat"), "pours/tipped", { least: 0.1 }),
    ],
  });
}

/** The tamper is lifted and pressed down, and the handle of the basket turned into the machine. */
function tamps(): IStagedCase {
  const { espressoMachine } = AutoMovieArchetypeBarHospitality.REFERENCE;
  const [tamper, handle] = [onPart("machine", "tamper"), onPart("machine", "portafilterGrip")];
  return companyCase("service-tamp-and-lock", {
    seconds: 4.8, boxes: [workBench()], things: () => [lying(AutoMovieArchetypeBarHospitality.create({ location: here(), id: "machine", kind: "espressoMachine", ...espressoMachine }), { at: workBench.place(0, 0.62), facing: 180, fixed: true, values: [{ of: "portafilter", value: 45 }] })],
    does: () => [
      propAct.shapes("holds tamper", BEGIN, "right", FINGERS.rounded, 0.6, at("tamps/end")), propAct.drives({ id: "tamps", from: BEGIN, join: propAct.worked(gripOf({ on: tamper, fingers: AXES.back, before: { y: 0.03, z: 0.05 }, hold: nearly(20) })), joint: ["machine", "tamperLift"], arrives: 0.7, values: [[0.05, 0.4], [0, 0.6]], lasts: 0.05 }),
      propAct.shapes("holds handle", at("tamps/end"), "right", FINGERS.gripped, 0.6, at("locks/end")), propAct.drives({ id: "locks", from: at("tamps/end"), join: barGrip.join("right", { on: handle, radius: espressoMachine.handleDiameter / 2 }), joint: ["machine", "portafilter"], arrives: 0.7, values: [[0, 0.5]], lasts: 0.1 }),
      propAct.home(at("locks/end"), "right", 0.6), ...steadies("steadies", "left", at("tamps/end"), { a: outAt({ x: 0.17, y: TOP + 0.16, z: 0.58 }, AXES.left, AXES.up), b: facing(onPart("a", "leftPalm")), hold: nearly(25) }, 0.6, "locks/end"),
      seen.moved(tamper, "tamps/contact", "tamps/value0", { least: 0.045 }, seen.UP), seen.moved(tamper, "tamps/value0", "tamps/value1", { most: -0.045 }, seen.UP), seen.moved(handle, "locks/contact", "locks/value0", { least: 0.05 }),
    ],
  });
}

/** A pitcher is held up to a wand, swirled and poured. */
function steams(): IStagedCase {
  const [pitcher, stands] = [onPart("pitcher"), workBench.spot(STAND.x, STAND.z, 90)];
  // The lip looks to the left, and the handle to the hand.
  const place = (x: number, y: number, z: number): IAutoMovieFrameReference => outAt({ x, y, z }, AXES.up, AXES.left);
  const swirl = (x: number, z: number): IAutoMovieFrameReference => place(-0.16 + x, TOP + 0.16, 0.36 + z);
  return companyCase("service-steam-and-pour", {
    seconds: 8.6, boxes: [workBench()],
    things: () => [cup(), lying(AutoMovieArchetypePourVessel.create({ location: here(), id: "pitcher", kind: "pitcher", height: 0.17, diameter: 0.11, mass: 0.68 }, 1), { at: workBench.place(STAND.x, STAND.z), facing: 90 })],
    does: () => [
      propAct.takes({ id: "takes", from: BEGIN, thing: "pitcher", grip: barGrip.join("right", { on: onPart("pitcher", "grip"), radius: 0.006, turn: 180, hold: "firm" }), lies: stands, arrives: 0.7, closes: { digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("puts/leaves") }),
      propAct.brings("steams", at("takes/end"), [propAct.comes(pitcher, place(-0.15, TOP + 0.18, 0.4), 0.5, SQUARE)], 1.2), propAct.leads("comes", at("steams/end"), pitcher, [[swirl(0.025, 0), 0.4]]),
      propAct.rounds({ id: "swirls", from: at("comes/arrival0"), end: pitcher, places: propAct.circle(swirl, 0.025), count: 4, seconds: 0.4 }), ...pours(at("swirls/end"), onPart("pitcher", "lip"), { turnX: { type: "held", value: 70 } }),
      propAct.puts({ id: "puts", from: at("pours/end"), thing: "pitcher", on: stands, arrives: 0.7 }), seen.apart(pitcher, swirl(0, 0), ["comes/arrival0", "swirls/end"], { least: 0.02, most: 0.03 }),
    ],
  });
}
