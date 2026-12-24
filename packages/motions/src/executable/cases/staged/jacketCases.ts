import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingGroup, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { propAct } from "./propAct";

/**
 * A jacket that is laid on, held up for somebody else, zipped and taken out of a sleeve, and small
 * fasteners that go through or along their opening.
 *
 * All metres, degrees and seconds are chosen.
 *
 * The jacket goes as one piece, since somebody holds it open by its collar or it hangs on the shoulders, and its sleeves are the
 * openings that an arm goes through.
 */
export function jacketCases(): readonly IStagedCase[] {
  return [
    partnerCoat(), drapes(), zips("close"), zips("open"), pinched("grooming-garment-pinch", 0.04), pinched("grooming-garment-pinch-aside", -0.03), sleevesIn(), sleeveOut(), button("close"), button("open"),
    zipPull("open"), zipPull("close"), separatingZip(),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const TURNED: companyCase.IPerson = { id: "b", at: { x: 0, y: 0, z: 0.45 } };

/** Metres from the open zip to its upper stop. */
const ZIP: number = 0.15;

function jacket(more: { readonly width?: number; readonly depth?: number; readonly sleeveWidth?: number; readonly length?: number } = {}): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeStageJacket.create({ location: here(), id: "jacket", mass: 0.46, width: 0.39, depth: 0.3, sleeveWidth: 0.19, sleeveLength: 0.04, length: 0.48, zipTravel: ZIP, ...more });
}

/** Where the middle of its upper back lies on somebody, over the joint of the chest. */
function collar(person: string, more: Partial<IAutoMovieVector3> = {}): IAutoMovieFrameOffset {
  return shifted(onPart(person, "chest"), { x: 0, z: 0, ...more, y: 0.16 + (more.y ?? 0) });
}

/** The person wears it from the first second on. */
function worn(): IAutoMovieStagingGroup {
  return propAct.joins("jacket worn", STAGE_START, { a: onPart("jacket"), b: collar("a") }, null);
}

/** By its back collar over the shoulders of somebody who stands before the person. */
function partnerCoat(): IStagedCase {
  return companyCase("dressing-partner-coat", {
    seconds: 3.4, persons: [{ id: "a" }, TURNED], things: () => [inHand.loose(jacket())],
    does: () => [
      inHand.round("right", "jacket", "backCollar", 0.018, {}, at("puts/leaves")), propAct.shapes("grips", STAGE_START, "right", FINGERS.gripped, 0.2, at("puts/leaves")),
      propAct.puts({
        id: "puts", from: BEGIN, thing: "jacket", on: collar("b"), arrives: 0.6, clear: 0.05, releases: 0.6, returns: { arrives: 0.6 },
        through: [propAct.comes(onPart("jacket"), collar("b", { y: 0.06, z: -0.12 }), 0.8, propAct.within(15))],
      }),
      seen.apart(onPart("jacket", "wear"), onPart("b", "chest"), ["puts/contact", "puts/end"], { most: 0.17 }),
    ],
  });
}

/** Both hands hold it up by the seams of the shoulders, lay it on, let go and pat the shoulders twice. */
function drapes(): IStagedCase {
  const seam = (side: AutoMovieHumanSide): gripOf.IHand => ({ side, on: onPart("jacket", side === "left" ? "shoulderSeamLeft" : "shoulderSeamRight"), fingers: AXES[side === "left" ? "ahead" : "back"] });
  const { on: _, side: __, ...right } = seam("right");
  const joins: number = 0.7;
  const pats = (side: AutoMovieHumanSide): IAutoMovieStagingStatement => {
    const top = onPart("b", `${side}ShoulderTop`);
    return propAct.presses(`${side} pats`, at("puts/end"), `${side}Palm`, [[top, 0.4, 0.1], [top, 0.25, 0.1]], { clear: 0.05 });
  };
  return companyCase("wardrobe-drape-coat", {
    seconds: 5.8, persons: [{ id: "a" }, TURNED], things: () => [inHand.loose(jacket({ width: 0.42, depth: 0.32, sleeveWidth: 0.2, length: 0.55 }))],
    does: () => [
      inHand.pinched("jacket", { ...right, site: "shoulderSeamRight" }, at("puts/leaves")), propAct.shapes("right pinches", STAGE_START, "right", FINGERS.pinched, 0.2, at("puts/leaves")),
      propAct.steadies("left joins", "left", BEGIN, propAct.worked(gripOf(seam("left"))), joins, at("puts/leaves"))[0]!, propAct.shapes("left pinches", BEGIN, "left", FINGERS.pinched, joins, at("puts/leaves")),
      propAct.puts({
        id: "puts", from: at("left joins/contact"), thing: "jacket", on: collar("b"), arrives: 0.9, clear: 0.05, releases: 0.4, returns: null,
        through: [propAct.comes(onPart("jacket"), collar("b", { y: 0.12, z: -0.12 }), 0.9, propAct.within(15))],
      }),
      ...SIDES.flatMap((side) => [pats(side), propAct.home(at(`${side} pats/end`), side, 0.6)]),
      seen.apart(onPart("jacket", "wear"), onPart("b", "chest"), ["puts/contact", "puts/leaves"], { most: 0.17 }),
    ],
  });
}

/** The right hand draws the zip of the worn jacket over its whole way, and the left one holds the edge below it. */
function zips(way: "close" | "open"): IStagedCase {
  const [from, to] = way === "close" ? [0, ZIP] : [ZIP, 0];
  return companyCase(`dressing-${way}-zip`, {
    seconds: 3.2, things: () => [inHand.loose(jacket(), [{ of: "zip", value: from }])],
    does: () => [
      worn(), propAct.shapes("pinches", BEGIN, "right", FINGERS.pinched, 0.8, at("draws/end")), propAct.shapes("left pinches", BEGIN, "left", FINGERS.pinched, 0.8, at("draws/end")),
      // The length of both places runs up, and their last axis to the left.
      propAct.drives({ id: "draws", from: BEGIN, join: propAct.worked(gripOf({ on: onPart("jacket", "zip"), fingers: { x: 0.6, y: 0, z: 0.8 } })), joint: ["jacket", "zip"], arrives: 0.8, values: [[to, 0.9]], lasts: 0.1 }),
      ...propAct.steadies("holds the edge", "left", BEGIN, propAct.worked(gripOf({ side: "left", on: onPart("jacket", "frontEdgeLeft"), at: { x: -0.12, y: 0, z: 0 }, fingers: { x: 0.6, y: 0, z: -0.8 } })), 0.8, "draws/end"), propAct.home(at("draws/end"), "right", 0.6),
      seen.moved(onPart("jacket", "zip"), "draws/contact", "draws/value0", way === "close" ? { least: 0.9 * ZIP } : { most: -0.9 * ZIP }, seen.UP),
    ],
  });
}

/** The right hand pinches the edge of the collar and draws the jacket some metres to the left of the wearer, where it keeps it. */
function pinched(name: string, left: number): IStagedCase {
  return companyCase(name, {
    seconds: 2.4, things: () => [inHand.loose(jacket())],
    does: () => [
      propAct.joins("jacket worn", STAGE_START, { a: onPart("jacket"), b: collar("a") }, at("takes/lifts")),
      // The place at the collar looks ahead, so the fingers point to the left across it.
      propAct.takes({ id: "takes", from: BEGIN, thing: "jacket", grip: gripOf({ on: onPart("jacket", "hold"), fingers: AXES.left }), lies: null, arrives: 0.4, loads: 0.4 }),
      propAct.keeps("draws", at("takes/lifts"), propAct.comes(onPart("jacket"), collar("a", { x: left }), 0.5, propAct.SQUARE)),
      seen.moved(onPart("jacket", "hold"), "takes/contact", "draws/arrival", left > 0 ? { least: 0.01 } : { most: -0.01 }, seen.LEFT),
    ],
  });
}

/** The hand goes from above its opening down through the sleeve, or back out of it, with the fingers down the sleeve. */
function threads(id: string, from: IAutoMovieInstantReference, side: AutoMovieHumanSide, way: "in" | "out"): IAutoMovieStagingGroup {
  // The last axis of the opening runs down the sleeve.
  const along = (metres: number): IAutoMovieFrameOffset => shifted(onPart("jacket", `${side}SleeveOpening`), { z: metres });
  const [above, below] = [along(-0.12), along(0.3)];
  return propAct.leads(id, from, onPart("a", `${side}Palm`), way === "in" ? [[above, 0.4], [below, 0.6]] : [[below, 0.4], [above, 0.6]], SLEEVED);
}

const TILT = { type: "bounded", least: -40, most: 40 } as const;
const SLEEVED: IAutoMovieDirections = { turnX: TILT, turnY: TILT, turnZ: { type: "open" } };

/** The left hand lays the jacket on the shoulders, and then each arm goes through its sleeve. */
function sleevesIn(): IStagedCase {
  return companyCase("handling-jacket-sleeves-in", {
    seconds: 6.2, things: () => [inHand.loose(jacket())],
    does: () => [
      inHand.round("left", "jacket", "hold", 0.018, {}, at("puts/leaves")), propAct.shapes("grips", STAGE_START, "left", FINGERS.gripped, 0.2, at("puts/leaves")),
      propAct.puts({
        id: "puts", from: BEGIN, thing: "jacket", on: collar("a"), arrives: 0.5, clear: 0.04, releases: 0.2, returns: { side: "left", arrives: 0.45 },
        through: [propAct.comes(onPart("jacket"), collar("a", { y: 0.12, z: -0.04 }), 0.8, propAct.within(25))],
      }),
      threads("right arm", at("puts/end"), "right", "in"), propAct.home(at("right arm/arrival1"), "right", 0.4), threads("left arm", at("right arm/arrival1", 0.4), "left", "in"), propAct.home(at("left arm/arrival1"), "left", 0.4),
      seen.apart(onPart("jacket", "wear"), onPart("a", "chest"), ["puts/contact", "left arm/arrival1"], { most: 0.17 }),
      ...SIDES.map((side) => seen.moved(`${side}Palm`, `${side} arm/arrival0`, `${side} arm/arrival1`, { most: limbs.arm(-0.518) }, seen.UP)),
    ],
  });
}

/** The right arm goes into its sleeve and out of it again. */
function sleeveOut(): IStagedCase {
  return companyCase("dressing-sleeve-out", {
    seconds: 3.8, things: () => [inHand.loose(jacket())],
    does: () => [
      worn(), threads("goes in", BEGIN, "right", "in"), threads("comes out", at("goes in/arrival1", 0.4), "right", "out"), propAct.home(at("comes out/arrival1"), "right", 0.6),
      seen.moved("rightPalm", "comes out/arrival0", "comes out/arrival1", { least: limbs.arm(0.518) }, seen.UP),
    ],
  });
}

/** A small thing that a thread or a track holds until a hand pinches it and draws it straight to another place, where it stays. */
interface IDrawn {
  readonly thing: string;
  readonly side: AutoMovieHumanSide;
  readonly from: IAutoMovieInstantReference;

  /** Where it is at first, and the way. */
  readonly start: IAutoMovieVector3;
  readonly way: IAutoMovieVector3;

  /** Out of it toward the palm, and where the fingers point. */
  readonly grip: Pick<gripOf.IHand, "out" | "fingers">;
  readonly seconds: readonly [reach: number, draw: number, back: number];
}

function drawn({ thing, side, from, start, way, grip, seconds: [reach, draw, back] }: IDrawn): readonly IAutoMovieStagingStatement[] {
  const [takes, puts] = [`takes ${thing}`, `draws ${thing}`];
  const placed = (share: number) => worldAt({ x: start.x + share * way.x, y: start.y + share * way.y, z: start.z + share * way.z });
  return [
    propAct.joins(`${thing} waits`, STAGE_START, { a: onPart(thing), b: placed(0) }, at(`${takes}/lifts`)),
    propAct.takes({ id: takes, from, thing, grip: gripOf({ side, on: onPart(thing), ...grip }), lies: null, closes: { side }, arrives: reach, loads: 0.1, holds: at(`${puts}/leaves`) }),
    propAct.puts({
      id: puts, from: at(`${takes}/end`), thing, on: placed(1), arrives: draw / 2, clear: 0, returns: { side, arrives: back },
      // Half way it is on the straight line too.
      through: [propAct.comes(onPart(thing), placed(0.5), draw / 2, propAct.SQUARE)],
    }),
    seen.moved(onPart(thing), `${takes}/end`, `${puts}/contact`, { least: Math.hypot(way.x, way.y, way.z) - 0.002 }),
  ];
}

/** Where a button and the pull of a zip sit before the right side of the chest, and how far they go. */
const CENTRE: IAutoMovieVector3 = { x: -0.1, y: 1.15, z: 0.3 };
const STROKE: number = 0.026;

/** A cube that a pinch holds. */
function piece(id: string, half: IAutoMovieVector3, place: IAutoMovieVector3) {
  return placeBox({ id, half, mass: 0.005, at: place });
}

function shiftedBy({ x, y, z }: IAutoMovieVector3, by: Partial<IAutoMovieVector3>): IAutoMovieVector3 {
  return { x: x + (by.x ?? 0), y: y + (by.y ?? 0), z: z + (by.z ?? 0) };
}

/** Through the slit of a stiff edge of cloth, between its upper and its lower lip. */
function button(way: "close" | "open"): IStagedCase {
  const start: IAutoMovieVector3 = way === "close" ? CENTRE : shiftedBy(CENTRE, { x: STROKE });
  const lip = (id: string, up: number) => placeBox({ id, half: { x: 0.0005, y: 0.015, z: 0.012 }, mass: null, at: shiftedBy(CENTRE, { x: STROKE / 2, y: up * 0.021, z: 0.008 }) });
  return companyCase(`dress-button-${way}`, {
    seconds: 2.2, boxes: [piece("button", { x: 0.0015, y: 0.0045, z: 0.0045 }, start), lip("upper lip", 1), lip("lower lip", -1)],
    // The palm looks away from the body, and the thumb and the index hold the rim.
    does: () => drawn({ thing: "button", side: "right", from: BEGIN, start, way: { x: way === "close" ? STROKE : -STROKE, y: 0, z: 0 }, grip: { out: AXES.back, fingers: { x: 0.6, y: 0.8, z: 0 } }, seconds: [0.4, 0.45, 0.4] }),
  });
}

/** Along the teeth, which run across. */
function zipPull(way: "close" | "open"): IStagedCase {
  const start: IAutoMovieVector3 = way === "open" ? CENTRE : shiftedBy(CENTRE, { x: STROKE });
  return companyCase(`dress-zip-${way}`, {
    seconds: 2.2, boxes: [piece("pull", { x: 0.003, y: 0.004, z: 0.003 }, start), placeBox({ id: "teeth", half: { x: 0.04, y: 0.003, z: 0.001 }, mass: null, at: shiftedBy(CENTRE, { x: STROKE / 2, z: 0.0045 }) })],
    does: () => drawn({ thing: "pull", side: "right", from: BEGIN, start, way: { x: way === "open" ? STROKE : -STROKE, y: 0, z: 0 }, grip: { out: AXES.back, fingers: { x: 0.6, y: 0.8, z: 0 } }, seconds: [0.4, 0.45, 0.4] }),
  });
}

/** The left hand seats the pin in the retainer, and then the right one draws the pull away along the teeth. */
function separatingZip(): IStagedCase {
  const seat: IAutoMovieVector3 = { x: -0.05, y: 1.15, z: 0.15 };
  const [pin, pull] = [shiftedBy(seat, { z: 0.025 }), shiftedBy(seat, { x: 0.012, z: 0.02 })];
  const cube: IAutoMovieVector3 = { x: 0.004, y: 0.004, z: 0.005 };
  return companyCase("dress-separating-zip-close", {
    seconds: 4.4, boxes: [piece("pin", cube, pin), piece("pull", cube, pull), placeBox({ id: "retainer", half: { x: 0.005, y: 0.005, z: 0.005 }, mass: null, at: shiftedBy(seat, { z: -0.0055 }) })],
    does: () => [
      ...drawn({ thing: "pin", side: "left", from: BEGIN, start: pin, way: { x: 0, y: 0, z: -0.02 }, grip: { out: AXES.left, fingers: { x: 0, y: 0.8, z: 0.6 } }, seconds: [1, 0.5, 0.5] }),
      ...drawn({ thing: "pull", side: "right", from: at("draws pin/contact"), start: pull, way: { x: 0, y: 0, z: 0.3 }, grip: { out: AXES.right, fingers: { x: 0, y: 0.8, z: 0.6 } }, seconds: [0.5, 1, 0.5] }),
    ],
  });
}
