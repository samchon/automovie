import { AutoMovieArchetypeFood, AutoMovieArchetypeFoodPortion, AutoMovieArchetypeFryingPan, AutoMovieArchetypeKitchenUtensil, AutoMovieArchetypeSpoon, AutoMovieArchetypeTableKnife, AutoMovieArchetypeTableware } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";

import { outOf } from "../../../internal/whole-body/outOf";
import { OPEN } from "../../../internal/statement/OPEN";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { at } from "../../../internal/statement/at";
import { after } from "../../../internal/statement/after";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen as seen } from "./bodySeen";
import { circled } from "./circled";
import { companyCase } from "./companyCase";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { partModel } from "./partModel";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { pulsed } from "./pulsed";
import { softBlock } from "./softBlock";
import { still } from "../../../internal/expression/still";
import { workBench } from "./workBench";
import { inclined } from "./inclined";

/**
 * Work at a kitchen counter: food is cut, peeled, grated, kneaded, rolled, stirred, tossed, tasted and plated.
 *
 * All metres, degrees and seconds are chosen.
 *
 * Dough goes from one stated shape to the next while hands and pin press it. A blade goes the way that it has through what it cuts.
 */
export function kitchenCases(): readonly IStagedCase[] {
  return [
    dices("pushCut", 0.018, 0.02, 0), dices("mince", 0.012, 0, 0.05), rocks("", EICHENLAUB, 0.0455), rocks("-long", LONG_KNIFE, 0.055), peels(), grates(), kneads(), rollsDough(), stirs(), swirls(), flips(), tastes(), plates(),
  ];
}

const { TOP } = workBench;
const { REFERENCE, create } = AutoMovieArchetypeKitchenUtensil;
const { loose, lying } = inHand;
const { ANYHOW, nearly, rounds, steadies } = propAct;

const EICHENLAUB = { model: "eichenlaub", gripDiameter: 0.0095 } as const;
const LONG_KNIFE = { length: 0.32, blade: 0.2, bladeWidth: 0.045, bladeThickness: 0.0025, gripDiameter: 0.0095, kg: 0.18 } as const;

function knife(sizes: typeof EICHENLAUB | typeof LONG_KNIFE): IPlacedModel {
  return loose(partModel("knife", AutoMovieArchetypeTableKnife.part(sizes)));
}

/** A tool in the right hand from the first second on, by a handle of the stated radius. */
function wields(thing: string, radius: number, x: number = 0): readonly IAutoMovieStagingStatement[] {
  return inHand.grips("right", thing, "grip", radius, { x });
}

/** Where cuts begin, and how many there are, each some seconds and a bit farther to the left. */
const CUT = { x: -0.05, z: 0.5, count: 5, seconds: 0.4, feed: 0.01 } as const;

/** The curled fingers of the left hand hold the food beside the blade and go along with it. */
function guides(from: IAutoMovieInstantReference, z: number): readonly IAutoMovieStagingStatement[] {
  const claw = (index: number): IAutoMovieFrameReference => outAt({ x: CUT.x + 0.1 + index * CUT.feed, y: TOP + 0.075, z }, { x: 0.5, y: -0.87, z: 0 }, { x: -0.87, y: -0.5, z: 0 });
  const palm = onPart("a", "leftPalm");
  return [
    propAct.shapes("claws", BEGIN, "left", FINGERS.claw, 0.6, at(`guides/arrival${CUT.count - 2}`)), propAct.brings("holds food", BEGIN, [propAct.comes(palm, claw(0), 0.8, nearly(25))], from),
    propAct.leads("guides", from, palm, stopsOf((index) => [claw(index + 1), CUT.seconds]), nearly(25)), propAct.home(at(`guides/arrival${CUT.count - 2}`), "left", 0.6),
  ];
}

/** One stop, or more, for each way between two cuts. */
function stopsOf(stop: (index: number) => propAct.IStop): readonly [propAct.IStop, ...propAct.IStop[]] {
  const [first, ...others] = Array.from({ length: CUT.count - 1 }, (_, index) => stop(index));
  return [first!, ...others];
}

/** The whole edge comes down on the board again and again, pushed ahead or not. */
function dices(style: string, lift: number, push: number, slope: number): IStagedCase {
  const edge = onPart("knife", "face");
  const place = (index: number, up: number, back: number): IAutoMovieFrameReference => outAt({ x: CUT.x + index * CUT.feed, y: TOP + up, z: CUT.z - back + slope * up }, AXES.down, AXES.ahead);
  const [first, ...others] = Array.from({ length: CUT.count - 1 }, (_, index): readonly propAct.IStop[] => [[place(index + 0.5, 2 * lift, push), CUT.seconds / 2], [place(index + 1, 0.001, 0), CUT.seconds / 2]]).flat();
  return companyCase(`kitchen-${style}`, {
    seconds: 0.3 + 0.8 + 4 * CUT.seconds + 0.9, tables: [workBench()], things: () => [knife(EICHENLAUB)],
    does: () => [
      ...wields("knife", EICHENLAUB.gripDiameter / 2), propAct.leads("comes", BEGIN, edge, [[place(0, 0.001, 0), 0.8]], nearly(8)), propAct.leads("cuts", at("comes/arrival0"), edge, [first!, ...others], nearly(8)),
      ...guides(at("comes/arrival0"), CUT.z), propAct.home(at("cuts/arrival7"), "right", 0.6),
    ],
  });
}

/** The tip stays on the board while the edge rises and falls about it. */
function rocks(name: string, sizes: typeof EICHENLAUB | typeof LONG_KNIFE, arm: number): IStagedCase {
  const [edge, tip] = [onPart("knife", "face"), onPart("knife", "tip")];
  /** Only its height is stated. */
  const height: IAutoMovieDirections = { ...ANYHOW, x: OPEN, z: OPEN };
  const board = { x: CUT.x, y: TOP, z: CUT.z };
  // As high as an arm that has turned up from the board.
  const [up, down] = [circled(worldAt(board), { z: arm }, "x", -18), worldAt({ ...board, y: TOP + 0.001 })];
  const [first, ...others] = Array.from({ length: CUT.count - 1 }).flatMap((): readonly propAct.IStop[] => [[up, CUT.seconds / 2], [down, CUT.seconds / 2]]);
  return companyCase(`kitchen-rockDice${name}`, {
    seconds: 0.3 + 0.8 + 4 * CUT.seconds + 0.9, tables: [workBench()], things: () => [knife(sizes)],
    does: () => [
      ...wields("knife", sizes.gripDiameter / 2), propAct.leads("comes", BEGIN, edge, [[outAt({ x: CUT.x, y: TOP + 0.001, z: CUT.z }, AXES.down, AXES.ahead), 0.8]], nearly(8)),
      propAct.slides({ id: "stays", from: at("comes/arrival0"), on: shifted(workBench.spot(CUT.x, CUT.z), { z: arm }), end: tip, arrives: 0.02, tilt: 120, points: [[0, 0], [4 * CUT.feed, 0, 4 * CUT.seconds - 0.02]] }),
      propAct.leads("cuts", at("comes/arrival0"), edge, [first!, ...others], height), ...guides(at("comes/arrival0"), CUT.z - arm), propAct.home(at("cuts/arrival7"), "right", 0.6),
      seen.moved(tip, "comes/arrival0", "cuts/arrival0", { most: 0.01 }, AXES.up),
    ],
  });
}

function apple(): IPlacedModel {
  return loose(AutoMovieArchetypeFood.create({ location: here(), id: "apple", kind: "apple", model: "medium" }, 1));
}

/** The blade goes down over the skin and back over it, and the other hand turns the apple between. */
function peels(): IStagedCase {
  const [skin, blade] = [onPart("apple", "bite"), onPart("peeler", "bladeEdge")];
  const shown = (degrees: number): IAutoMovieFrameReference => outAt({ x: 0.04, y: 1.08, z: 0.34 }, inclined(AXES.right, AXES.back, degrees), AXES.down);
  // The skin falls away before and behind the middle of a stroke.
  const over = (y: number, z: number): IAutoMovieFrameReference => facing(shifted(skin, { y, z }));
  const round = (id: string, from: string) => rounds({
    id, from: at(from), end: blade, count: 3, seconds: 0.6, hold: nearly(35), places: [[over(0, 0), 0.25], [over(-0.005, 0.02), 0.45], [over(0.02, 0.02), 0.6], [over(0.02, -0.02), 0.85], [over(-0.005, -0.02), 1]],
  });
  return companyCase("kitchen-peel", {
    seconds: 6.2, things: () => [loose(create({ location: here(), id: "peeler", kind: "peeler", ...REFERENCE.peeler }, 1)), apple()],
    does: () => [
      ...wields("peeler", 0.009), inHand.round("left", "apple", "grip", 0.035), propAct.shapes("holds round", STAGE_START, "left", FINGERS.rounded, 0.2, null),
      propAct.brings("shows", BEGIN, [propAct.comes(skin, shown(0), 0.7, nearly(15))], at("peels/end")), propAct.leads("comes", BEGIN, blade, [[over(-0.005, -0.02), 0.8]], nearly(35)),
      round("peels", "comes/arrival0"), propAct.brings("turns", at("peels/end"), [propAct.comes(skin, shown(40), 0.5, nearly(15))], at("peels on/end")), round("peels on", "turns/brought"),
      ...SIDES.map((side) => propAct.home(at("peels on/end"), side, 0.6)), seen.apart(blade, skin, ["comes/arrival0", "peels/end"], { most: 0.03 }),
    ],
  });
}

/** An apple goes down and up over the face of a grater that the other hand steadies. */
function grates(): IStagedCase {
  const [face, bite, half] = [onPart("grater", "grateFace"), onPart("apple", "bite"), 0.3];
  return companyCase("kitchen-grate", {
    seconds: 5, tables: [workBench()], things: () => [lying(create({ location: here(), id: "grater", kind: "grater", ...REFERENCE.grater }, 1), { at: workBench.place(0.02, 0.5), facing: -90 }), apple()],
    does: () => [
      inHand.round("right", "apple", "grip", 0.035), propAct.shapes("holds round", STAGE_START, "right", FINGERS.rounded, 0.2, null),
      ...steadies("steadies", "left", BEGIN, barGrip.join("left", { on: onPart("grater", "grip"), radius: 0.008 }), 0.7, "grates/end"), propAct.shapes("grips", BEGIN, "left", FINGERS.gripped, 0.7, at("grates/end")),
      propAct.slides({ id: "grates", from: BEGIN, on: face, end: bite, arrives: 0.8, tilt: 30, points: [[0, -0.05], [0, 0.05, half], ...Array.from({ length: 3 }).flatMap((): readonly propAct.IPoint[] => [[0, -0.05, half], [0, 0.05, half]]), [0, -0.05, half]] }),
      propAct.home(at("grates/end"), "right", 0.6), seen.moved(face, "grates/begin", "grates/end", { most: 0.003 }), seen.moved(bite, "grates/contact", "grates/end", { most: 0.01 }),
    ],
  });
}

/** A soft wheat dough on the bench: its middle, metres ahead, and its size. How it gives is chosen. */
function dough(z: number, size: Pick<softBlock.IBlock, "form" | "sites">): IAutoMovieStagingBody {
  return softBlock({ ...size, id: "dough", at: workBench.place(0, z), density: 1100, stiffness: 10000, contraction: 0.45 });
}

/** A point of the dough is no higher over the bench than what pressed it, give or take 5 mm. */
function pressed(site: string, when: IAutoMovieInstantReference, height: number): IAutoMovieStagingStatement {
  return seen.past(onPart("dough", site), workBench.spot(0, 0), AXES.up, when, { most: height + 0.005 });
}

/** Both palms push the dough away, fold it back and turn it, with the weight of the trunk behind. */
function kneads(): IStagedCase {
  const palm = (side: AutoMovieBodySide, y: number, z: number, spread: number): IAutoMovieFrameReference => outAt({ x: spread * outOf(side), y: TOP + y, z }, AXES.down, AXES.ahead);
  const [seconds, leans] = [1.3, { "chest.flexion": 25 }];
  /** Shares of a round at which the palms are away and back. */
  const [away, back] = [0.385, 0.69];
  const whole: softBlock.IForm = { width: 0.2, height: 0.06, depth: 0.2 };
  /** It slopes down from the hands' first place to the far half, and goes apart to the sides. */
  const pushed: softBlock.IForm = { width: 0.23, height: (along) => (along < -0.25 ? 0.06 : along < 0 ? 0.052 : along === 0 ? 0.04 : 0.03), depth: 0.22 };
  const moment = (round: number, share: number) => at("left kneads/begin", (round + share) * seconds);
  return companyCase("kitchen-knead", {
    seconds: 0.3 + 0.6 + 2 * seconds + 0.9, tables: [workBench()], boxes: [dough(0.5, { form: whole, sites: { "under left": [3, 3] } })],
    does: () => [
      ...SIDES.flatMap((side) => [
        propAct.shapes(`${side} curves`, BEGIN, side, FINGERS.cupped, 0.5, at(`${side} kneads/end`)), propAct.leads(`${side} comes`, BEGIN, onPart("a", `${side}Palm`), [[palm(side, 0.06, 0.42, 0.09), 0.6]], nearly(20)),
        rounds({ id: `${side} kneads`, from: at(`${side} comes/arrival0`), end: onPart("a", `${side}Palm`), count: 2, seconds, hold: nearly(20), places: [[palm(side, 0.03, 0.55, 0.05), away], [palm(side, 0.06, 0.41, 0.05), back], [palm(side, 0.06, 0.42, 0.09), 1]] }),
        propAct.home(at(`${side} kneads/end`), side, 0.6),
      ]),
      playRows("leans", 0.9, pulsed(still(leans), [leans], { count: 2, seconds, rise: 0.5 })),
      ...[0, 1].flatMap((round) => [softBlock.forms(`goes away ${round}`, "dough", during(moment(round, 0), moment(round, away)), pushed), softBlock.forms(`comes back ${round}`, "dough", during(moment(round, away), moment(round, back)), whole)]),
      seen.moved("sternum", "left comes/arrival0", "leans/key1", { least: limbs.leg(0.044) }, AXES.ahead),
      pressed("under left", moment(0, away), 0.03),
    ],
  });
}

/** A pin goes away and back over the dough under both hands. */
function rollsDough(): IStagedCase {
  const [pin, near, far] = [onPart("pin"), 0.42, 0.6];
  /** Metres of the dough before the pin, and under it. */
  const [thick, thin] = [0.02, 0.01];
  const on = (z: number): IAutoMovieFrameReference => shifted(workBench.spot(0, z), { y: thin });
  const leans = { "chest.flexion": 15 };
  const grip = (side: AutoMovieBodySide) => barGrip.join(side, { on: onPart("pin", `${side}Grip`), radius: 0.0125 });
  return companyCase("kitchen-roll-dough", {
    seconds: 4, tables: [workBench()], boxes: [dough(0.52, { form: { width: 0.2, height: thick, depth: 0.24 }, sites: { middle: [2, 2] } })],
    things: () => [lying(create({ location: here(), id: "pin", kind: "rollingPin", ...REFERENCE.rollingPin }, 1), { at: workBench.place(0, 0.46, thick) })],
    does: () => [
      ...SIDES.flatMap((side) => [propAct.shapes(`${side} grips`, BEGIN, side, FINGERS.grippedThick, 0.8, null), ...steadies(`${side} holds`, side, BEGIN, grip(side), 0.8, null)]),
      propAct.leads("rolls", at("left holds/contact"), pin, [[on(far), 0.6], [on(near), 0.5], [on(far), 0.6], [on(near), 0.5]]), playRows("leans", 1.1, pulsed(still(leans), [leans], { count: 2, seconds: 1.1, rise: 0.6 })),
      // The first way thins what lies before the pin, and the way back the rest.
      softBlock.forms("goes thin", "dough", during(at("left holds/contact"), at("rolls/arrival0")), { width: 0.24, height: (along) => (along === -0.5 ? thick : thin), depth: 0.3 }),
      softBlock.forms("goes thin on", "dough", during(at("rolls/arrival0"), at("rolls/arrival1")), { width: 0.28, height: thin, depth: 0.34 }),
      seen.moved(pin, "left holds/contact", "rolls/arrival0", { least: 0.13 }, AXES.ahead),
      pressed("middle", at("rolls/arrival0"), thin),
    ],
  });
}

function pan(place: inHand.ILies): IPlacedModel {
  return lying(AutoMovieArchetypeFryingPan.create({ location: here(), id: "pan", ...AutoMovieArchetypeFryingPan.REFERENCE }, 1), place);
}

/** Metres from the middle line of the handle of a pan to its skin. */
const HANDLE: number = 0.012;

/** The blade goes round in a pan that the other hand holds. */
function stirs(): IStagedCase {
  const [middle, blade] = [{ x: -0.02, y: TOP + 0.05, z: 0.66 }, onPart("spatula", "workingFace")];
  const place = (on: IAutoMovieFrameReference): IAutoMovieFrameReference => outAt(ORIGIN, { x: 0, y: 0.714, z: 0.7 }, { x: 0, y: -0.7, z: 0.714 }, on);
  return companyCase("kitchen-stir", {
    // The handle of the pan points to the left hand.
    seconds: 4.2, tables: [workBench()], things: () => [pan({ at: workBench.place(middle.x, middle.z), facing: 135 }), loose(create({ location: here(), id: "spatula", kind: "spatula", ...REFERENCE.spatula }, 1))],
    does: () => [
      ...wields("spatula", 0.01), propAct.shapes("grips too", BEGIN, "left", barGrip.closed(HANDLE), 0.8, at("stirs/end")),
      ...steadies("steadies", "left", BEGIN, barGrip.join("left", { on: onPart("pan", "grip"), radius: HANDLE }), 0.8, "stirs/end"),
      propAct.leads("comes", BEGIN, blade, [[place(worldAt({ ...middle, x: middle.x + 0.04 })), 0.8]], nearly(35)), rounds({ id: "stirs", from: at("comes/arrival0"), end: blade, places: propAct.circle(worldAt(middle), 0.04, place), count: 3, seconds: 0.8, hold: nearly(35) }), propAct.home(at("stirs/end"), "right", 0.6),
      seen.apart(blade, worldAt(middle), ["comes/arrival0", "stirs/end"], { least: 0.035, most: 0.045 }), seen.moved(onPart("pan"), "comes/arrival0", "stirs/end", { most: 0.003 }),
    ],
  });
}

/** Where the pan stands, its handle to the person. */
const HOB = { x: -0.1, z: 0.68 } as const;

/** The pan is taken off the hob, moved, and put back, with what lies in it. */
function moved(name: string, seconds: number, moves: (from: IAutoMovieInstantReference) => readonly IAutoMovieStagingStatement[], last: string, holds: readonly IPlacedModel[] = []): IStagedCase {
  return companyCase(name, {
    seconds, tables: [workBench()], things: () => [pan({ at: workBench.place(HOB.x, HOB.z), facing: 180 }), ...holds],
    does: () => [
      propAct.takes({
        id: "takes", from: BEGIN, thing: "pan", grip: barGrip.join("right", { on: onPart("pan", "grip"), radius: HANDLE, hold: "firm" }), lies: workBench.spot(HOB.x, HOB.z, 180), arrives: 0.8, holds: at("puts/leaves"),
        closes: { ...propAct.WHOLE_HAND, radius: HANDLE },
      }),
      ...moves(at("takes/end")), propAct.puts({ id: "puts", from: at(last), thing: "pan", on: workBench.spot(HOB.x, HOB.z, 180), arrives: 0.6 }), seen.moved(onPart("pan"), "takes/contact", "puts/leaves", { most: 0.004 }),
    ],
  });
}

function swirls(): IStagedCase {
  const [thing, middle] = [onPart("pan"), { x: HOB.x, y: TOP + 0.05, z: 0.64 }];
  const place = (on: IAutoMovieFrameReference): IAutoMovieFrameReference => outAt(ORIGIN, AXES.up, AXES.back, on);
  return moved("kitchen-swirl-pan", 5.6, (from) => [propAct.leads("comes", from, thing, [[place(worldAt({ ...middle, x: middle.x + 0.04 })), 0.6]]), rounds({ id: "swirls", from: at("comes/arrival0"), end: thing, places: propAct.circle(worldAt(middle), 0.04, place), count: 2, seconds: 1 })], "swirls/end");
}

/** The pan dips ahead, is snapped up and back, and twice catches the slice that it has thrown, turned over. */
function flips(): IStagedCase {
  const place = (ahead: number, up: number, pitch: number): IAutoMovieFrameReference => outAt({ x: HOB.x, y: TOP + up, z: HOB.z + ahead }, inclined(AXES.up, AXES.ahead, pitch), inclined(AXES.back, AXES.up, pitch));
  const toss: readonly [propAct.IStop, propAct.IStop, propAct.IStop] = [[place(0.08, 0.05, 12), 0.35], [place(-0.04, 0.14, -14), 0.18], [place(0, 0.07, 0), 0.35]];
  const [thing, bottom] = [onPart("pan"), onPart("pan", "inside")];
  const lies = { a: onPart("food", "rest"), b: bottom };
  const over = { a: shifted(onPart("food", "top"), undefined, turnedBy("x", 180)), b: bottom };
  const [first, second] = [at("tosses/arrival2"), at("tosses/arrival5")];
  /** So long after a throw: `Math.SQRT2` up to the highest place and twice that back down, as under any weight. */
  const flown = (id: string, thrown: IAutoMovieInstantReference, share: number): IAutoMovieStagingStatement => ({ ...after(id, thrown, { type: "pendulum", as: "time", length: THROWN, share }), location: here() });
  return moved("kitchen-flip-pan", 5.2, (from) => [
    flown("peaks", first, Math.SQRT2), flown("lands", first, 2 * Math.SQRT2), flown("lands again", second, 2 * Math.SQRT2),
    // Nothing holds the slice between two of these, so it flies.
    propAct.joins("lies", STAGE_START, lies, first), propAct.joins("lies turned", at("lands"), over, second), propAct.joins("lies back", at("lands again"), lies, null),
    seen.moved(onPart("food"), "tosses/arrival2", "peaks", { least: THROWN / 2 }, AXES.up),
    propAct.leads("tosses", from, thing, [[place(0, 0.07, 0), 0.5], ...toss, ...toss]),
  ], "tosses/arrival6", [loose(AutoMovieArchetypeFoodPortion.create({ location: here(), id: "food", kind: "steak", fixed: { width: 0.1, height: 0.012, depth: 0.1, mass: 0.12 } }))]);
}

/** Metres that the slice is thrown up from where it would land at the height of its throw. */
const THROWN: number = 0.15;

/** A spoon is dipped, cooled before the lips, tasted and judged. The other palm goes along under it. */
function tastes(): IStagedCase {
  const [bowl, mouth] = [onPart("spoon", "face"), onPart("a", "mouth")];
  // The bowl is up and the handle goes out to the right. Before the lips both are stated in their axes.
  const toHand = { x: -0.8, y: 0, z: 0.6 } as const;
  const lips = (before: number, below: number): IAutoMovieFrameReference => outAt({ x: 0, y: before, z: -below }, AXES.ahead, { x: 0.8, y: 0.6, z: 0 }, mouth);
  const blows = FACES.blowing;
  const judges = { "head.flexion": 12, mouthPucker: 0.15 };
  return companyCase("kitchen-taste", {
    seconds: 7, tables: [workBench()], things: () => [pan({ at: workBench.place(-0.1, 0.7), fixed: true }), loose(AutoMovieArchetypeSpoon.create({ location: here(), id: "spoon", length: 0.15, bowl: 0.04, gripDiameter: 0.0095, mass: 0.04 }))],
    does: () => [
      inHand.pinched("spoon", { site: "grip" }), propAct.shapes("pinches", STAGE_START, "right", FINGERS.pinched, 0.2, null),
      propAct.leads("raises", BEGIN, bowl, [[outAt({ x: -0.1, y: TOP + 0.02, z: 0.62 }, AXES.up, { x: -0.7, y: 0, z: -0.7 }), 0.8], [outAt({ x: -0.04, y: 1.25, z: 0.36 }, AXES.up, toHand), 0.8]], nearly(20)),
      propAct.brings("cools", at("raises/arrival1"), [propAct.comes(bowl, lips(0.08, 0.02), 0.5, nearly(12))], 0.9), propAct.brings("tastes", at("cools/end"), [propAct.comes(bowl, lips(0.012, 0), 0.5, nearly(12))], 0.5),
      propAct.brings("lowers", at("tastes/end"), [propAct.comes(bowl, outAt({ x: -0.08, y: 1.2, z: 0.36 }, AXES.up, toHand), 0.6, nearly(20))], 0.6), propAct.home(at("lowers/end"), "right", 0.6),
      propAct.brings("catches", at("raises/arrival0"), [propAct.comes(onPart("a", "leftPalm"), shifted(bowl, { y: -0.09 }), 0.8, nearly(30))], at("tastes/end")), propAct.home(at("catches/end"), "left", 0.6), propAct.shapes("cups", at("raises/arrival0"), "left", FINGERS.cupped, 0.6, at("catches/end")),
      playRows.once("blows", 2.2, blows, [0.3, 0.9, 0.2]), playRows.once("judges", 4.3, judges, [0.6, 0.6, 0.5]),
      seen.apart(bowl, mouth, ["cools/brought", "cools/end"], { least: 0.06, most: 0.1 }), seen.apart(bowl, mouth, ["tastes/brought", "tastes/end"], { most: 0.02 }),
    ],
  });
}

/** A piece goes from the blade onto a plate, and the other hand strews something over it. */
function plates(): IStagedCase {
  const [spot, blade] = [{ x: -0.02, z: 0.54 }, onPart("spatula", "workingFace")];
  const over = (y: number, back: number): IAutoMovieFrameReference => outAt({ x: spot.x - back, y: TOP + y, z: spot.z - back }, AXES.up, { x: 0.6, y: 0, z: 0.8 });
  const strewn = (x: number): IAutoMovieFrameReference => shifted(onPart("plate", "top"), { x, y: 0.15 });
  const pad = onPart("a", "leftIndexPad");
  return companyCase("kitchen-plate-and-garnish", {
    seconds: 6, tables: [workBench()],
    things: () => [
      lying(AutoMovieArchetypeTableware.create({ location: here(), id: "plate", kind: "plate", model: "dinnerPlate" }, 1), { at: workBench.place(spot.x, spot.z) }), loose(create({ location: here(), id: "spatula", kind: "spatula", ...REFERENCE.spatula }, 1)),
      loose(AutoMovieArchetypeFoodPortion.create({ location: here(), id: "piece", kind: "piece" })),
    ],
    does: () => [
      ...wields("spatula", 0.01), inHand.holds("piece", { a: onPart("piece", "rest"), b: blade }, at("lays/leaves")), propAct.leads("comes", BEGIN, blade, [[over(0.14, 0), 0.9]], nearly(8)),
      propAct.puts({ id: "lays", from: at("comes/arrival0"), thing: "piece", on: onPart("plate", "top"), hold: nearly(5), arrives: 0.6, releases: 0.1, returns: null }), propAct.leads("clears", at("lays/end"), blade, [[over(0.14, 0.12), 0.5]], nearly(20)),
      propAct.home(at("clears/arrival0"), "right", 0.6), propAct.shapes("pinches", at("clears/arrival0"), "left", FINGERS.pinched, 0.6, at("strews/end")), propAct.leads("reaches", at("clears/arrival0"), pad, [[strewn(-0.02), 0.8]], ANYHOW),
      rounds({ id: "strews", from: at("reaches/arrival0"), end: pad, places: [[strewn(0.02), 0.5], [strewn(-0.02), 1]], count: 3, seconds: 0.5, hold: ANYHOW }), propAct.home(at("strews/end"), "left", 0.6),
      seen.apart(onPart("piece"), blade, "clears/arrival0", { least: 0.1 }), seen.apart(onPart("piece"), onPart("plate", "top"), ["lays/contact", "strews/end"], { most: 0.03 }),
    ],
  });
}
