import { AutoMovieArchetypeHolster, AutoMovieArchetypeSword } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieFrameOffset, IAutoMovieStagingBody, IAutoMovieStagingGroup, IAutoMovieVector3 } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { held } from "../../../internal/statement/held";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionHandling } from "../../../templates/interaction/handling/AutoMovieMotionHandling";
import { AutoMovieMotionSelectiveSetDown } from "../../../templates/interaction/handling/AutoMovieMotionSelectiveSetDown";
import { outOf } from "../../../internal/whole-body/outOf";
import { AXES } from "./AXES";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { companyCase } from "./companyCase";
import { digitBends } from "./digitBends";
import { goesHome } from "./goesHome";
import { graspOf } from "./graspOf";
import { gripOf } from "./gripOf";
import { handAt } from "./handAt";
import { inHand } from "./inHand";
import { promised } from "./promised";
import { propAct } from "./propAct";
import { stick } from "./stick";
import { tableAt } from "./tableAt";
import { upright } from "./upright";

/**
 * A knife leaves its sheath along the opening and goes back into it, a rod goes down a narrow tube,
 * and a hand that keeps one block takes a second one and puts only that down.
 *
 * All places and seconds are chosen.
 */
export function passageCases(): readonly IStagedCase[] {
  return [drawn("handling-draw-from-carrier", 0.15), sheathed(), drawn("handling-take-from-carrier-cut-gripped", 0.02), notTaken(), threaded(), selected("right", ["Thumb", "Index", "Middle"]), selected("left", ["Thumb", "Index"])];
}

const BEGIN = at(STAGE_START.id, 0.3);

/** Metres from the guard of the knife to its point, of the point over the mouth when it is out, and of the grip round. */
const BLADE: number = 0.178;
const CLEAR: number = 0.03;
const GRIP: number = 0.012;

/** What a knife in a sheath at the right hand does. */
function carried(name: string, seconds: number, does: () => readonly (IAutoMovieStagingGroup | ReturnType<typeof promised>)[]): IStagedCase {
  return companyCase(name, {
    seconds,
    things: (): readonly IPlacedModel[] => [
      placeModel({
        declaration: AutoMovieArchetypeHolster.create({ location: here(), id: "sheath", kind: "sheath", blade: "knife", length: 0.34, width: 0.045, thickness: 0.016, wall: 0.004, throat: 0.04, throatLip: 0.006, mass: 0.1 }, 1),
        at: { x: -0.25, y: 0.6, z: 0.25 }, fixed: true,
      }),
      inHand.placed(placeModel({ declaration: AutoMovieArchetypeSword.create({ location: here(), id: "knife", kind: "knife", bladeLength: BLADE, bladeWidth: 0.028, hiltLength: 0.12, balance: 0.02, mass: 0.28 }, 1), at: { x: 0, y: 0, z: 0 } })),
    ],
    does,
  });
}

/** A place over the bottom of the blade's way, metres from the mouth. */
function overMouth(y: number): IAutoMovieFrameOffset {
  return shifted(onPart("sheath", "mouth"), { y });
}

/** The knife stays in the sheath until a moment. */
function stays(lasts: Parameters<typeof inHand.holds>[2]): IAutoMovieStagingGroup {
  return inHand.holds("knife", { a: onPart("knife", "tip"), b: facing(overMouth(-BLADE)) }, lasts);
}

/** The hand closes on the grip, whose thumb end looks up. */
function takes(loads: number, holds: Parameters<typeof AutoMovieMotionHandling.takeFromCarrier>[0]["holds"]): IAutoMovieStagingGroup {
  return AutoMovieMotionHandling.takeFromCarrier({
    id: "takes", location: here(), from: BEGIN, grip: barGrip.join("right", { on: onPart("knife", "grip"), radius: GRIP, turn: 180, hold: "firm" }), arrives: 0.4, loads, holds, closes: graspOf({ on: "knife" }), stance: UNSTATED,
  });
}

/** The point comes straight out over the mouth. */
function draws(): IAutoMovieStagingGroup {
  return AutoMovieMotionHandling.drawFromCarrier({
    id: "draws", location: here(), from: at("takes/end"), guide: { a: onPart("knife", "tip"), b: facing(overMouth(0)), hold: { y: OPEN } },
    free: { end: onPart("knife", "tip"), target: facing(overMouth(CLEAR)), arrives: 0.45, stance: UNSTATED }, carry: null,
  });
}

/** A knife that is drawn as soon as the grip has closed, however short that was. */
function drawn(name: string, loads: number): IStagedCase {
  const point = onPart("knife", "tip");
  return carried(name, 0.3 + 0.4 + loads + 0.45 + 0.4, () => [
    stays(at("takes/end")), takes(loads, null), draws(),
    promised("the blade is out", here(), at("draws/drawn"), { type: "distance", from: held(point, STAGE_START), to: point, along: AXES.up }, { least: BLADE + CLEAR - 0.01 }),
  ]);
}

/** The knife is drawn, goes back in, and the hand lets go. */
function sheathed(): IStagedCase {
  return carried("handling-put-down-aperture", 3.6, () => [
    stays(at("takes/end")), takes(0.15, at("goes in/leaves")), draws(),
    AutoMovieMotionHandling.putDownAperture({
      id: "goes in", location: here(), from: at("draws/end"), grip: null, place: { a: overMouth(-BLADE), b: onPart("knife", "tip"), clear: BLADE }, arrives: 0.45, releases: 0.2, opens: null, returns: goesHome(), stays: null, stance: UNSTATED,
      through: [{ end: onPart("knife", "tip"), target: facing(overMouth(CLEAR)), arrives: 0.4, stance: UNSTATED }],
    }),
  ]);
}

/** The hand turns back before it has the grip, and the knife stays. */
function notTaken(): IStagedCase {
  const point = onPart("knife", "tip");
  const palm = onPart("a", "rightPalm");
  return carried("handling-take-from-carrier-cut-before-grip", 1.6, () => [
    stays(null), propAct.passes("turns back", BEGIN, [propAct.comes(palm, shifted(onPart("knife", "grip"), { y: 0.15 }), 0.3, propAct.nearly(180)), goesHome()]),
    promised("the knife stays", here(), at("turns back/end"), { type: "distance", from: held(point, STAGE_START), to: point }, { most: 0.002 }),
  ]);
}

/** Metres of the tube: half its opening, its wall, its height, and its seat over the table. */
const TUBE = { inner: 0.018, wall: 0.006, mouth: 0.12, seat: 0.005 } as const;

/** A rod comes to a place beside the tube, over its mouth, halfway down and to its seat. */
function threaded(): IStagedCase {
  const base: IAutoMovieVector3 = { x: -0.2, y: 0.75, z: 0.35 };
  const { inner, wall, mouth, seat } = TUBE;
  const off: number = inner + wall / 2;
  const side = (id: string, x: number, z: number): IAutoMovieStagingBody =>
    placeBox({ id, mass: null, half: { x: x === 0 ? inner + wall : wall / 2, y: mouth / 2, z: x === 0 ? wall / 2 : inner }, at: { x: base.x + x, y: base.y + mouth / 2, z: base.z + z } });
  const tip = onPart("rod", "bottom");
  const past = (x: number, y: number, arrives: number) => ({ end: tip, target: facing(worldAt({ ...base, x: base.x + x, y: base.y + y })), hold: propAct.nearly(2), arrives, stance: UNSTATED });
  return companyCase("handling-put-down-aperture-by-way", {
    seconds: 3, tables: [tableAt(base, { x: 0.3, z: 0.2 })], boxes: [side("left wall", off, 0), side("right wall", -off, 0), side("front wall", 0, off), side("back wall", 0, -off), stick.loose(stick({ id: "rod", radius: 0.01, length: 0.3, mass: 0.06 }))],
    does: () => [
      inHand.holds("rod", barGrip.join("right", { on: upright(shifted(onPart("rod", "middle"), { y: 0.09 })), radius: 0.01, hold: "firm" }), at("goes in/leaves")),
      AutoMovieMotionHandling.putDownAperture({
        id: "goes in", location: here(), from: BEGIN, grip: null, place: { a: worldAt({ ...base, y: base.y + seat }), b: tip, clear: 0.05, hold: { turnY: OPEN } }, through: [past(0.1, 0.2, 0.6), past(0, mouth, 0.3), past(0, mouth / 2, 0.2)],
        arrives: 0.2, releases: 0.2, opens: null, returns: goesHome(), stays: null, stance: UNSTATED,
      }),
    ],
  });
}

/** The first block goes under the outer digits, and the free ones carry the second one to its mark. */
function selected(side: AutoMovieBodySide, digits: NonNullable<graspOf.IHand["digits"]>): IStagedCase {
  const [out, top] = [outOf(side), 0.75];
  const half: IAutoMovieVector3 = { x: 0.015, y: 0.01, z: 0.015 };
  const lies = (x: number): IAutoMovieVector3 => ({ x: x * out, y: top, z: 0.45 });
  const takesOff = (id: string, from: IAutoMovieVector3, up: number) => ({
    support: { a: worldAt(from), b: onPart(id, "bottom"), clear: 0.03 }, grip: gripOf({ side, on: onPart(id, "middle"), out: AXES.up, fingers: AXES.ahead }), arrives: 0.45, loads: 0.12, closes: graspOf({ side, on: id, digits, open: "pinched" }),
    carry: { end: onPart(id, "middle"), target: worldAt({ ...from, y: top + up }), arrives: 0.4, hold: propAct.nearly(40), stance: UNSTATED }, stance: UNSTATED,
  });
  const selectedBlock = onPart("selected", "middle");
  return companyCase(side === "right" ? "handling-selective-set-down" : "handling-selective-set-down-left-two-digits", {
    seconds: 4.4, tables: [tableAt({ x: 0.4 * out, y: top, z: 0.7 }, { x: 0.8, z: 0.45 })], boxes: [...([["selected", 0.2], ["retained", 0.3]] as const).map(([id, x]) => placeBox({ id, half, mass: 0.05, at: { ...lies(x), y: top + half.y } }))],
    does: () => [
      AutoMovieMotionSelectiveSetDown.stage({
        id: "sorts", location: here(), from: BEGIN, stowed: 0.35, takes: takesOff("retained", lies(0.3), 0.08), selects: takesOff("selected", lies(0.2), 0.06),
        stows: { to: { a: shifted(onPart("a", `${side}Palm`), { y: 0.02, z: 0.05 }), b: onPart("retained", "middle"), hold: propAct.nearly(30) }, overlap: 0.1, holds: null, closes: { bends: digitBends("a", side, "pinched"), arrives: 0.2 }, stance: UNSTATED },
        sets: { place: { a: worldAt(lies(0.05)), b: onPart("selected", "bottom"), clear: 0.03, hold: { turnY: OPEN } }, arrives: 0.5, releases: 0.15, opens: null, returns: { end: onPart("a", `${side}Palm`), target: handAt(side, { from: "world", out: 0.2, up: top + 0.2, ahead: 0.35, fingers: AXES.ahead, palm: AXES.down }), arrives: 0.35, stance: UNSTATED }, stays: null, stance: UNSTATED },
      }),
      promised("the kept one is off the table", here(), at("sorts/end"), { type: "distance", from: worldAt(lies(0)), to: onPart("retained", "middle"), along: AXES.up }, { least: 0.05 }),
      promised("the other one lies", here(), at("sorts/end"), { type: "distance", from: worldAt(lies(0.05)), to: selectedBlock, along: AXES.up }, { most: 0.02 }),
    ],
  });
}
