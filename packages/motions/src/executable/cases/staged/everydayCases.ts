import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeBox, AutoMovieArchetypeDesktopKeyboard, AutoMovieArchetypeTablet } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";

import { eyesTurned } from "../../../internal/expression/eyesTurned";
import { ZERO } from "../../../internal/statement/ZERO";
import { bounded } from "../../../internal/statement/bounded";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionSeat } from "../../../templates/locomotion/floor/AutoMovieMotionSeat";
import { AutoMovieMotionStance } from "../../../templates/locomotion/walking/AutoMovieMotionStance";
import { FACES } from "../../../internal/expression/FACES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { ALWAYS } from "./ALWAYS";
import { AXES } from "./AXES";
import { BEGIN } from "./BEGIN";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bodySeen } from "./bodySeen";
import { comesTo } from "./comesTo";
import { companyCase } from "./companyCase";
import type { fingerBends } from "./fingerBends";
import { goesOn } from "./goesOn";
import { inHand } from "./inHand";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { pair } from "../../../internal/expression/pair";
import { partModel } from "./partModel";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { pulsed } from "./pulsed";
import { seatOf } from "./seatOf";
import { seatWay } from "./seatWay";
import { seated } from "./seated";
import { setCase } from "./setCase";
import { standingCase } from "./standingCase";
import { still } from "../../../internal/expression/still";
import { tableAt } from "./tableAt";
import { tilted } from "../../../internal/whole-body/tilted";
import { shoulders } from "../../../internal/expression/shoulders";
import { outOf } from "../../../internal/whole-body/outOf";
import { says } from "./says";
import { HANGING } from "../../../internal/whole-body/HANGING";
import { ON_FACE } from "./ON_FACE";

/**
 * What a person does all day: stands, shifts the weight, tilts the head, sits down and gets up, looks about,
 * swipes, types, leans and pats, and what lives over a person who only stands.
 *
 * All sizes, degrees and seconds are chosen.
 *
 */
export function everydayCases(): readonly IStagedCase[] {
  return [
    ...SIDES.flatMap((side) => [shifts(side, false), shifts(side, true)]), ...tilts(), stands(), sits(), turnsSeated(),
    swipes("right"), swipes("left"), types("standing"), types("seated"), types("pause"), leansBack(), leansForearm(), pats("right"), pats("left"), ...layers(),
  ];
}

/** The hips go over one foot, and back if asked. */
function shifts(side: AutoMovieBodySide, returns: boolean): IStagedCase {
  const over = { hips: limbs.legs({ x: 0.11 * outOf(side) }), arms: HANGING } as const;
  return setCase(`everyday-shift-weight-${side}${returns ? "-and-return" : ""}`, {
    positions: [{ ...over, name: "shifted", arrives: 0.8 }, { ...over, name: "kept", arrives: 0.5 }, ...(returns ? [{ name: "returned", arrives: 0.8, ...setCase.STANDS } as const] : [])],
    contacts: seatWay.feet(), balanced: ALWAYS, also: [bodySeen.moved(onPart("a"), "set/begin", "set/shifted", side === "left" ? { least: limbs.leg(0.1), most: limbs.leg(0.12) } : { least: limbs.leg(-0.12), most: limbs.leg(-0.1) }, AXES.left)],
  });
}

/** Seconds there, of the stay, and back. */
function tilts(): readonly IStagedCase[] {
  const tilt = (name: string, degrees: number, [rise, hold, fall]: readonly [number, number, number]): IStagedCase => standingCase(`everyday-head-tilt-${name}`, 0.3 + rise + hold + fall + 0.3, () => [
    playRows.once("tilts", 0.3, { "head.abduction": degrees }, [rise, hold, fall]),
    bodySeen.past("crown", "chin", AXES.left, ["tilts/key1", "tilts/key2"], degrees > 0 ? { most: limbs.metre(-0.03) } : { least: limbs.metre(0.03) }), bodySeen.past("crown", "chin", AXES.left, "tilts/key3", { least: limbs.leg(-0.01), most: limbs.leg(0.01) }),
  ]);
  return [tilt("left", -15, [0.4, 0.4, 0.4]), tilt("right", 15, [0.4, 0.4, 0.4]), tilt("long-look", 15, [0.3, 1, 0.6])];
}

function stands(): IStagedCase {
  return standingCase("everyday-stand", 2, () => [], () => [AutoMovieMotionStance.still({ id: "a stands", location: here(), from: STAGE_START, body: "a", balanced: true, lasts: null })]);
}

/** Down on the seat, a short rest, and up again. */
function sits(): IStagedCase {
  const seat = { body: "a", on: seatOf.TOP } as const;
  return seatWay.before(companyCase("everyday-sit", {
    seconds: 1.4 + 0.6 + 1.4 + 0.4, persons: [{ id: "a", moves: true }],
    does: () => [
      AutoMovieMotionSeat.sit({ ...seat, id: "sits", location: here(), from: STAGE_START, until: at("rises/begin"), seconds: { lowers: 0.77, sits: 0.63 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0 }),
      AutoMovieMotionSeat.rise({ ...seat, id: "rises", location: here(), from: at("sits/end", 0.6), seconds: { gathers: 0.49, rises: 0.42, stands: 0.49 }, gatherLean: 0.35, riseLean: 0.1 }),
      bodySeen.moved(onPart("a"), STAGE_START.id, "sits/sits", { most: limbs.leg(-0.33) }, AXES.up), bodySeen.moved(onPart("a"), "sits/sits", "rises/stands", { least: limbs.leg(0.33) }, AXES.up),
    ],
  }));
}

/** On a seat the chest turns, the head tilts and the eyes look, there together and back together. */
function turnsSeated(): IStagedCase {
  const turned: playRows.IShown = { "chest.twist": 20, "head.abduction": -12 };
  return seated(standingCase("everyday-seated-hold", 2.5, () => [
    playRows.once("turns", 0.3, turned, [0.5, 0.8, 0.6]),
    AutoMovieMotionAttention.eyes({ body: "a", id: "looks", location: here(), from: BEGIN, toward: worldAt({ x: 1.2, y: 1.2, z: 2 }), arrives: 0.5, lasts: 0.8 }),
    bodySeen.past("rightShoulderTop", "leftShoulderTop", AXES.ahead, ["turns/key1", "turns/key2"], { least: limbs.leg(0.09) }), bodySeen.past("rightShoulderTop", "leftShoulderTop", AXES.ahead, "turns/key3", { least: limbs.leg(-0.021), most: limbs.leg(0.021) }),
  ]));
}

/** One hand holds a tablet from behind before the breast. The pad of the other index is drawn over it from the left to the right. */
function swipes(side: AutoMovieBodySide): IStagedCase {
  const [stroke, screen] = [0.04, onPart("tablet", "face")];
  const [holds, across]: readonly [AutoMovieBodySide, number] = side === "right" ? ["left", 0.5] : ["right", -0.5];
  const pad = onPart("a", `${side}IndexPad`);
  return companyCase(`everyday-swipe-${side}`, {
    seconds: 2.6, things: () => [inHand.loose(partModel("tablet", AutoMovieArchetypeTablet.part({ model: "wifi" })))],
    does: () => [
      inHand.pinched("tablet", { side: holds, at: { x: 0, y: 0.09, z: 0 }, out: AXES.back, fingers: { x: across, y: 0.866, z: 0 }, before: { y: 0.02, z: 0.03 } }), propAct.shapes("holds", STAGE_START, holds, FINGERS.cupped, 0.2, null),
      // Of the breastbone `+Y` looks ahead and `+Z` up. The glass looks to the eyes with its `+Z` down.
      propAct.brings("shows", STAGE_START, [propAct.comes(screen, outAt(limbs.arms({ x: 0, y: 0.55, z: 0 }), { x: 0, y: -0.87, z: 0.5 }, { x: 0, y: -0.5, z: -0.87 }, onPart("a", "sternum")), 0.6, propAct.within(12))], 2),
      propAct.shapes("points", BEGIN, side, FINGERS.one, 0.4, at("swipes/end")),
      propAct.slides({ id: "swipes", from: at("shows/brought"), on: shifted(screen, undefined, turnedBy("y", 180)), end: pad, arrives: 0.6, tilt: 50, points: [[stroke, 0], [-stroke, 0, 0.4]] }), propAct.home(at("swipes/end"), side, 0.5),
    ],
  });
}

type IDigit = keyof fingerBends.IFingers;

/**
 * The keys of a line with the fingers that own them.
 *
 * @reference [Feit, Weir and Oulasvirta 2016](https://doi.org/10.1145/2858036.2858233): How We Type (CHI 2016), key-to-finger ownership.
 */
const LINE: readonly (readonly [key: string, press: string, side: AutoMovieBodySide, digit: IDigit])[] = [
  ["h", "hPress", "right", "Index"], ["e", "ePress", "left", "Middle"], ["l", "lPress", "right", "Ring"], ["l", "lPress", "right", "Ring"], ["o", "oPress", "right", "Ring"], [" ", "spacePress", "right", "Thumb"],
  ["w", "wPress", "left", "Ring"], ["o", "oPress", "right", "Ring"], ["r", "rPress", "left", "Index"], ["l", "lPress", "right", "Ring"], ["d", "dPress", "left", "Middle"],
];

/** Each letter goes down under its own finger, with a rest behind the fifth one if asked. */
function types(way: "standing" | "seated" | "pause"): IStagedCase {
  const [first, each, dip, pause] = [0.9, 0.24, 0.002, way === "pause" ? 0.8 : 0];
  const place = way === "seated" ? { x: 0, y: 0.68, z: 0.36 } : { x: 0, y: 1.08, z: 0.36 };
  const when = (index: number): number => first + index * each + (index >= 5 ? pause : 0);
  const shown = companyCase(`everyday-type-${way}`, {
    seconds: when(LINE.length - 1) + 1, tables: [tableAt(place)],
    // Its near edge looks at the person.
    things: () => [placeModel({ declaration: partModel("keyboard", AutoMovieArchetypeDesktopKeyboard.part({ model: "touchId", margin: 0.008 })), at: place, facing: 180, fixed: true })],
    does: () => [
      ...SIDES.map((side) => propAct.shapes(`${side} curves`, BEGIN, side, FINGERS.rounded, 0.5, 0.05)),
      ...LINE.map(([key, press, side, digit], index): IAutoMovieStagingGroup => {
        // A finger that has just struck comes from no farther than the next key.
        const near: boolean = index > 0 && LINE[index - 1]![2] === side && LINE[index - 1]![3] === digit;
        const comes: number = near ? 0.11 : 0.24;
        return propAct.drives({
          id: `press${index}`, from: at(STAGE_START.id, when(index) - comes), join: { a: onPart("keyboard", key), b: facing(onPart("a", `${side}${digit}Pad`)), hold: tilted(60) },
          joint: ["keyboard", press], arrives: comes, values: [[dip, 0.04], [0, 0.04]], lasts: 0.02,
        });
      }),
      ...SIDES.map((side) => propAct.home(at(STAGE_START.id, when(LINE.length - 1) + 0.2), side, 0.6)),
    ],
  });
  return way === "seated" ? seated(shown) : shown;
}

/** The straight body leans on its back against a wall and stands up again. */
function leansBack(): IStagedCase {
  const [wall, leans] = [0.24, { hips: limbs.legs({ z: -0.08 }), chest: limbs.legs({ z: -0.14 }), arms: HANGING }] as const;
  const face = shifted(worldAt({ x: 0, y: 1.3, z: -wall }), undefined, turnedBy("x", 90));
  return setCase("everyday-lean-back", {
    beside: () => [], positions: [{ ...leans, name: "contact", arrives: 0.8 }, { ...leans, name: "release", arrives: 1.2 }, { ...setCase.STANDS, name: "stood", arrives: 0.8 }],
    contacts: [...seatWay.feet(), { a: face, b: onPart("a", "upperBack"), hold: { ...tilted(35), ...ON_FACE }, from: "contact", to: "release", sets: "still" }],
    balanced: [{ bodies: ["a"], from: "stood", to: null }],
    also: [bodySeen.past("yoke", onPart("a"), AXES.ahead, ["set/contact", "set/release"], { most: limbs.leg(-0.033) }), bodySeen.moved("sternum", "set/begin", "set/stood", { most: limbs.leg(0.021) })],
  });
}

/** One forearm bears on a counter over straight legs. */
function leansForearm(): IStagedCase {
  const leans = { hips: limbs.legs({ x: 0.02, z: 0.03 }), chest: limbs.legs({ x: 0.03, z: 0.13 }), arms: HANGING, hands: { left: { fingers: FINGERS.eased } } } as const;
  return goesOn("everyday-lean-forearm", setCase("everyday-lean-forearm", {
    positions: [{ ...leans, name: "contact", arrives: 0.8 }, { ...leans, name: "release", arrives: 1.2 }, { ...setCase.STANDS, name: "stood", arrives: 0.8 }],
    contacts: [...seatWay.feet(), { a: tableAt.spot({ x: 0.2 }), b: onPart("a", "leftForearm"), hold: { ...tilted(70), x: SOME, y: ZERO, z: SOME }, from: "contact", to: "release", sets: "still" }],
    balanced: [{ bodies: ["a"], from: "stood", to: null }], also: [bodySeen.past("yoke", onPart("a"), AXES.ahead, ["set/contact", "set/release"], { least: limbs.leg(0.033) })],
  }), { seconds: 0, tables: [tableAt({ x: 0, y: 1.05, z: 0.36 }, { kind: "counter" })], does: () => [] });
}

/** The flat palm comes down on its place three times. */
function pats(side: AutoMovieBodySide): IStagedCase {
  const palm = onPart("a", `${side}Palm`);
  const spot = tableAt.spot({ x: side === "right" ? -0.2 : 0.2 });
  return companyCase(`everyday-pat-${side}`, {
    seconds: 2.7, tables: [tableAt({ x: 0, y: 0.9, z: 0.35 })],
    does: () => [
      propAct.shapes("lies flat", BEGIN, side, FINGERS.flat, 0.4, at("pats/end")), propAct.presses("pats", BEGIN, palm, [[spot, 0.6, 0.1], [spot, 0.4, 0.1], [spot, 0.4, 0.1]], { clear: 0.08, hold: tilted(15) }),
      propAct.home(at("pats/end"), side, 0.5), bodySeen.past(palm, spot, AXES.up, ["pats/contact0", "pats/leave2"], { least: -0.003 }),
    ],
  });
}

/** What lives over a person who only stands on both feet for eight seconds, or holds something. */
function layers(): readonly IStagedCase[] {
  const lives = (name: string, does: () => readonly IAutoMovieStagingStatement[]): IStagedCase => standingCase(`layer-${name}`, 8, does);
  const chest = { type: "coordinate", coordinate: { body: "a", of: "chest", axis: "flexion" }, factor: -1 } as const;
  const breathes = (id: string, from: IAutoMovieInstantReference, period: number, amplitude: number, ramp: number, lasts: number | null): IAutoMovieStagingGroup =>
    AutoMovieMotionPosture.layOver({ id, location: here(), from, lasts, ramp, law: { type: "wave", period, sines: [{ amplitude, phase: 0 }] }, on: [chest] });
  const dejected: playRows.IShown = { "chest.flexion": 14, "neck.flexion": 10, "head.flexion": 6, ...shoulders({ up: -5, ahead: 8 }), ...FACES.defeated };
  const looks = (left: number, down: number): playRows.IShown => eyesTurned({ left, down });
  const drifts = (name: string, places: readonly (readonly [x: number, z: number])[], each: number, also: readonly IAutoMovieStagingStatement[] = []): IStagedCase => setCase(`layer-${name}`, {
    positions: places.map(([x, z], index) => ({ name: `sway${index}`, arrives: each, hips: limbs.legs({ x, z }), arms: HANGING })), contacts: seatWay.feet(), balanced: ALWAYS, also,
  });
  const nods: playRows.IShown = { "head.flexion": 5, ...pair({ browOuterUp: 0.2 }), browInnerUp: 0.3 };
  return [
    lives("breath-after-effort", () => [breathes("pants", STAGE_START, 1.6, 3.5, 1.5, 4), breathes("calms", at("pants/end"), 4, 1.2, 0.8, null), playRows("recovers", 0, [[0, FACES.panting], [4, FACES.panting], [3.5, still(FACES.panting)]])]),
    drifts("idle-waiting", [[0.013, 0.011], [-0.004, -0.013], [-0.015, 0.009], [0.007, -0.007]], 1.9, [
      playRows("drifts", 0, [[0, { "head.twist": 0, "head.flexion": 0 }], [2, { "head.twist": 6, "head.flexion": 1 }], [2.2, { "head.twist": -3, "head.flexion": 3 }], [2, { "head.twist": -6, "head.flexion": 0 }], [1.6, { "head.twist": 1, "head.flexion": 1 }]]),
      ...SIDES.map((side) => playRows(`${side} fingers`, side === "left" ? 0 : 0.6, pulsed({ [`${side}IndexProximal.flexion`]: 12, [`${side}MiddleProximal.flexion`]: 18 }, [{ [`${side}IndexProximal.flexion`]: 24, [`${side}MiddleProximal.flexion`]: 22 }, { [`${side}IndexProximal.flexion`]: 16, [`${side}MiddleProximal.flexion`]: 28 }], { count: 4, seconds: 1.5 }))),
    ]),
    lives("mood-dejected", () => [playRows("wears", 0, [[0, dejected], [8, dejected]]), bodySeen.bent("chest", ["wears/key0", "wears/key1"], 13, 15)]),
    lives("mood-tiring", () => [playRows("wears", 0, [[0, still(dejected)], [4, dejected], [4, dejected]]), bodySeen.bent("chest", "wears/key0", -1, 1), bodySeen.bent("chest", "wears/key2", 13, 15)]),
    lives("eyes-looking-about", () => [
      playRows("looks", 0, [[0, looks(0, 0)], [0.9, looks(0, 0)], [0.04, looks(3, 1)], [1.3, looks(3, 1)], [0.04, looks(-2, 2)], [1.6, looks(-2, 2)], [0.04, looks(-3.5, -1)], [1.2, looks(-3.5, -1)], [0.04, looks(1, 0)], [2.5, looks(1, 0)]]),
      ...[2.25, 5.2].map((when, index) => playRows(`blinks${index}`, when, [[0, pair({ eyeBlink: 0 })], [0.08, pair({ eyeBlink: 1 })], [0.14, pair({ eyeBlink: 0 })]])),
    ]),
    laughs(),
    drifts("weight-shift", [[0.055, 0], [0.05, 0.005], [-0.055, 0], [-0.05, 0.005]], 1.9, [bodySeen.moved(onPart("a"), "set/sway0", "set/sway2", { most: limbs.leg(-0.09) }, AXES.left)]),
    lives("speech-cadence", () => [
      // The accent falls on the middle.
      playRows("beats", 2.6, [[0, still(nods)], [0.3, { ...still(nods), "head.flexion": 2 }], [0.35, still(nods)], [0.45, { ...still(nods), "head.flexion": -1.5 }], [0.3, nods], [0.5, still(nods)], [0.4, { ...still(nods), "head.flexion": 2.5 }], [0.5, still(nods)]]),
      says("says", "a", at(STAGE_START.id, 2.4), 3.5), breathes("speaks", STAGE_START, 4.4, 1.5, 0.8, null), bodySeen.bent("head", "beats/key4", 4, 6),
    ]),
  ];
}

/** The chest shakes over a carton that hangs in the right hand. */
function laughs(): IStagedCase {
  const place = { x: 0, y: 0.8, z: 0.45 } as const;
  const load = onPart("load");
  return companyCase("layer-laugh-holding", {
    seconds: 3, tables: [tableAt(place)], things: () => [placeModel({ declaration: partModel("load", AutoMovieArchetypeBox.part({ width: 0.3, depth: 0.28, height: 0.2, kg: 0.6, sideHandles: true })), at: place })],
    does: () => [
      propAct.takes({
        id: "picks", from: BEGIN, thing: "load", grip: barGrip.join("right", { on: onPart("load", "rightGrip"), radius: 0.018 }), lies: tableAt.spot(), clear: 0.08, arrives: 0.4, loads: 0.2,
        closes: { side: "right", radius: 0.018, ...propAct.WHOLE_HAND }, carry: comesTo(load, worldAt({ ...place, y: 0.95 }), 0.55), stays: null,
      }),
      playRows("laughs", 1.5, [...pulsed({ "chest.flexion": 0, ...shoulders({}) }, [{ "chest.flexion": 8, ...shoulders({ up: 8 }) }], { count: 4, seconds: 0.3 })]), playRows.once("grins", 1.3, FACES.grin, [0.3, 1, 0.4]),
      bodySeen.bent("chest", "laughs/key1", 6, 10),
    ],
  });
}

const SOME = bounded(0.08);
