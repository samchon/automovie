import { AutoMovieMotionAttention } from "../../../templates/interaction/social/AutoMovieMotionAttention";
import { AutoMovieArchetypeGardenTool, AutoMovieArchetypeLure, AutoMovieArchetypeShovel, AutoMovieArchetypeSpinningRod } from "@automovie/archetypes";
import type { AutoMovieHumanSide, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FOOT_PARTS } from "../../../internal/whole-body/FOOT_PARTS";
import { outOf } from "../../../internal/whole-body/outOf";
import { SIDES } from "../../../internal/whole-body/SIDES";
import { AXES } from "./AXES";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { IStagedCase } from "./IStagedCase";
import { barGrip } from "./barGrip";
import { bendCase } from "./bendCase";
import { bodySeen as seen } from "./bodySeen";
import { companyCase } from "./companyCase";
import { diggable } from "./diggable";
import { footing } from "./footing";
import { goesOn } from "./goesOn";
import { gripOf } from "./gripOf";
import { inHand } from "./inHand";
import { knelt } from "./knelt";
import { laden } from "./laden";
import { limbs } from "./limbs";
import { outAt } from "./outAt";
import { playRows } from "./playRows";
import { propAct } from "./propAct";
import { setCase } from "./setCase";
import { softThing } from "./softThing";
import { tilted } from "../../../internal/whole-body/tilted";

/**
 * A bed is dug and planted at the feet, and a rod is cast, wound and pumped over water ahead.
 *
 * All metres, degrees and seconds are chosen.
 *
 * The earth is a layer in a hole of the ground. A blade that passes takes it out and bears it as a layer of its own, and it is
 * laid down again where the blade is tipped and where the palms draw it. A lure hangs on the line of a cast and leaves
 * with it. The line that runs off the reel behind it, and the one that runs taut to the water while it is wound, are a third of a
 * millimetre thick, which no hint shows.
 */
export function outdoorCases(): readonly IStagedCase[] {
  return [digs(), plants(), casts("overhead"), casts("sidearm"), reels(), fights()];
}

const BEGIN: IAutoMovieInstantReference = at(STAGE_START.id, 0.3);
const { loose, lying } = inHand;
const { ANYHOW, nearly, steadies, within } = propAct;
const HANGING = [0, 5] as const;

/** The shovel at a place, its shaft leaning ahead by some degrees. */
function shovelAt(x: number, y: number, z: number, leans: number = 0, from: IAutoMovieFrameReference = { type: "world" }): IAutoMovieFrameReference {
  return shifted(from, { x, y, z }, turnedBy("x", leans));
}

/** Twice: the blade is set down, trodden in, pried up, lifted, swung to the left and tipped out. */
function digs(): IStagedCase {
  const aside: IAutoMovieFrameReference = shifted({ type: "world" }, undefined, turnedBy("y", 60));
  const stand = { x: -0.1, y: 0, z: 0.46 } as const;
  const [set, sunk, pried, lifted, swung] = [shovelAt(-0.1, 0, 0.46), shovelAt(-0.1, -0.2, 0.46), shovelAt(-0.1, -0.17, 0.5, -16), shovelAt(-0.2, 0.35, 0.92, -48), shovelAt(-0.2, 0.35, 0.92, -48, aside)];
  const tipped: IAutoMovieFrameReference = shifted(swung, undefined, turnedBy("y", 60));
  const digging = { arms: HANGING, hands: { left: {}, right: {} } } as const;
  const bent = { ...digging, hips: limbs.legs({ y: -0.13, z: -0.18 }), chest: limbs.legs({ z: 0.02 }) } as const;
  const tread: IAutoMovieFrameReference = shifted(onPart("shovel", "step"), { x: -0.06 });
  const scoop = (index: number): readonly setCase.IPosition[] => [
    { ...digging, name: `set${index}`, arrives: 0.9, hips: limbs.legs({ x: 0.05 }) }, { ...digging, name: `trodden${index}`, arrives: 0.5, hips: limbs.legs({ x: 0.04, y: -0.02, z: 0.07 }) }, { ...digging, name: `sunk${index}`, arrives: 0.5, hips: limbs.legs({ x: 0.02, y: -0.05, z: 0.11 }) },
    { ...digging, name: `back${index}`, arrives: 0.5, hips: limbs.legs({ x: 0.04, y: -0.04 }) }, { ...bent, name: `pried${index}`, arrives: 0.7 }, { ...digging, name: `lifted${index}`, arrives: 0.9, hips: limbs.legs({ y: -0.05, z: -0.05 }) },
    { ...digging, name: `swung${index}`, arrives: 0.8, hips: limbs.legs({ x: 0.05, y: -0.05, z: -0.03 }) }, { ...digging, name: `dumped${index}`, arrives: 0.4, hips: limbs.legs({ x: 0.05, y: -0.05, z: -0.03 }) }, { ...digging, name: `shaken${index}`, arrives: 0.3, hips: limbs.legs({ x: 0.03, y: -0.03 }) },
  ];
  const moments: readonly number[] = [1, 2];
  const scooped = 0.0025;
  const stops: readonly propAct.IStop[] = moments.flatMap((): readonly propAct.IStop[] => [[set, 0.9], [set, 0.5], [sunk, 0.5], [sunk, 0.5], [pried, 0.7], [lifted, 0.9], [swung, 0.8], [tipped, 0.4], [tipped, 0.3]]);
  const twists = moments.flatMap((): readonly playRows.IRow[] => [[4, { "chest.twist": 0 }], [0.8, { "chest.twist": 30 }], [0.7, { "chest.twist": 30 }]]);
  // The right foot leaves the ground before each tread and comes back after it.
  const stood = (from: string, to: string | null): AutoMovieMotionPassage.ICourse["contacts"] => FOOT_PARTS.map((part) => footing(`right${part}`, {}, { from, to, sets: null }));
  const shown: IStagedCase = setCase("digs", {
    positions: [{ ...digging, name: "grips", arrives: 0.8, hips: {} }, ...scoop(1), ...scoop(2), { ...digging, name: "stood", arrives: 0.9, hips: {} }],
    contacts: [
      ...["leftHeel", "leftToePads"].map((part) => footing(part, {}, { from: "begin", to: null, sets: null })), ...stood("begin", "set1"), ...stood("back1", "set2"), ...stood("back2", null),
      ...moments.map((index) => ({ a: tread, b: onPart("a", "rightToePads"), hold: tilted(35), from: `trodden${index}`, to: `sunk${index}`, sets: `set${index}` })),
    ],
    balanced: [{ bodies: ["a", "shovel"], from: "begin", to: "set1" }, { bodies: ["a", "shovel"], from: "back1", to: "set2" }, { bodies: ["a", "shovel"], from: "back2", to: null }],
  });
  return goesOn("outdoor-shovel-dig", shown, {
    seconds: 0, things: () => [laden(lying(AutoMovieArchetypeShovel.create({ location: here(), id: "shovel", width: 0.22, length: 1.12, crossbar: 0.11, shaftDiameter: 0.035, mass: 2.3 }, 1), { at: stand }), {
      site: "face", part: "head", loads: moments.map((index) => ({ during: during(at(`set/back${index}`), at(`set/pried${index}`)), radius: 0.1, volume: scooped, of: { body: "earth", layer: "loose" } })),
    }), diggable({
      at: { x: -0.1, z: 0.57 }, half: { x: 0.25, z: 0.28 }, depth: 0.25, by: ["shovel"],
      heap: moments.map((index) => ({ during: during(at(`set/swung${index}`), at(`set/dumped${index}`)), at: onPart("shovel", "face"), radius: 0.15, volume: scooped, of: { body: "shovel", layer: "load" } })),
    })],
    does: () => [
      ...SIDES.map((side) => propAct.shapes(`${side} grips`, BEGIN, side, FINGERS.gripped, 0.7, null)),
      ...steadies("right holds", "right", BEGIN, barGrip.join("right", { on: onPart("shovel", "grip"), radius: 0.0175 }), 0.8, null), ...steadies("left holds", "left", BEGIN, barGrip.join("left", { on: onPart("shovel", "supportGrip"), radius: 0.0175, x: -0.2, turn: 180 }), 0.8, null),
      propAct.leads("works", at("set/grips"), onPart("shovel"), [stops[0]!, ...stops.slice(1), [set, 0.9]]), playRows("twists", 1.1, [[0, { "chest.twist": 0 }], ...twists, [0.9, { "chest.twist": 0 }]]),
      ...moments.flatMap((index) => [
        seen.apart("rightToePads", tread, [`set/trodden${index}`, `set/sunk${index}`], { most: 0.03 }), seen.moved(onPart("shovel", "face"), `set/trodden${index}`, `set/sunk${index}`, { most: -0.18 }, seen.UP),
        seen.moved(onPart("shovel", "grip"), `set/back${index}`, `set/pried${index}`, { most: limbs.metre(-0.2) }, seen.AHEAD), seen.moved(onPart("shovel", "face"), `set/pried${index}`, `set/lifted${index}`, { least: limbs.metre(0.45) }, seen.UP),
        seen.moved(onPart("shovel", "face"), `set/lifted${index}`, `set/swung${index}`, { least: limbs.metre(0.6) }, seen.LEFT),
      ]),
    ],
  });
}

/** On both knees: a hole is dug with a trowel, a plug set into it, and the soil drawn to it and firmed. */
function plants(): IStagedCase {
  const { REFERENCE, create } = AutoMovieArchetypeGardenTool;
  const [ground, bed, beside, pot] = [onPart("ground", "top"), 0.22, { x: -0.26, z: 0.05 }, { x: 0.3, z: 0.1 }];
  const [blade, plug] = [onPart("trowel", "scoopBlade"), onPart("seedling")];
  // The inside of the scoop looks up and ahead while its tip points down.
  const scoop = (x: number, y: number, z: number, out: IAutoMovieVector3, tip: IAutoMovieVector3): IAutoMovieFrameReference => outAt({ x, y, z: bed + z }, out, tip);
  const hold = nearly(20);
  const scooped = 0.0002;
  const drawn = (side: AutoMovieHumanSide): readonly IAutoMovieStagingStatement[] => {
    const out: number = outOf(side);
    const palm = (x: number, y: number): IAutoMovieFrameReference => outAt({ x: out * x, y, z: bed }, { x: -out * 0.5, y: -0.87, z: 0 }, AXES.ahead);
    return [
      propAct.shapes(`${side} cups`, at("sets/end"), side, FINGERS.cupped, 0.4, at(`${side} firms/arrival2`)), propAct.leads(`${side} firms`, at("sets/end"), onPart("a", `${side}Palm`), [[palm(0.18, 0.04), 0.4], [palm(0.08, 0.04), 0.7], [palm(0.08, 0.02), 0.4]], nearly(25)),
    ];
  };
  return knelt("outdoor-plant-seedling", "both", {
    seconds: 9.6,
    things: () => [
      // The trowel and the plug push more earth aside than the blade bears, so its load names no layer that it comes from.
      laden(lying(create({ location: here(), id: "trowel", kind: "handTrowel", ...REFERENCE.handTrowel }), { at: { ...beside, y: 0 } }), {
        site: "scoopBlade", part: "blade", loads: [{ during: during(at("digs/arrival1"), at("digs/arrival2")), radius: 0.04, volume: scooped }],
      }),
      lying(create({ location: here(), id: "seedling", kind: "seedlingPlug", ...REFERENCE.seedlingPlug }), { at: { ...pot, y: 0 } }), diggable({
        at: { x: 0, z: bed + 0.02 }, half: { x: 0.14, z: 0.14 }, depth: 0.15, by: ["trowel", "seedling"], heap: [{ during: during(at("digs/arrival3", -0.1), at("digs/arrival3")), at: blade, radius: 0.04, volume: scooped, of: { body: "trowel", layer: "load" } }],
        fills: SIDES.map((side) => ({ during: during(at(`${side} firms/arrival0`), at(`${side} firms/arrival1`)), at: onPart("a", `${side}Palm`), radius: 0.04, volume: 0.00015 })),
      }),
    ],
    does: (from) => [
      propAct.takes({ id: "takes", from, thing: "trowel", grip: gripOf({ on: onPart("trowel", "grip"), before: { y: 0.016, z: 0.03 } }), lies: shifted(ground, beside), arrives: 0.8, closes: { digits: ["Thumb", "Index", "Middle", "Ring", "Little"], open: "cupped" }, holds: at("lays/leaves") }),
      propAct.leads("digs", at("takes/end"), blade, [
        [scoop(-0.02, 0.01, 0, { x: 0, y: 0.6, z: 0.8 }, { x: 0, y: -0.8, z: 0.6 }), 0.6], [scoop(-0.02, -0.05, 0.02, { x: 0, y: 0.8, z: 0.6 }, { x: 0, y: -0.6, z: 0.8 }), 0.4], [scoop(-0.02, 0.12, 0, AXES.up, AXES.ahead), 0.5], [scoop(-0.22, 0.12, 0.04, { x: -0.8, y: -0.6, z: 0 }, AXES.ahead), 0.5],
      ], hold),
      propAct.puts({ id: "lays", from: at("digs/arrival3"), thing: "trowel", on: shifted(ground, beside), arrives: 0.6, returns: null }),
      // One hand lies under the roots and the other holds the stem.
      propAct.takes({ id: "lifts", from: at("lays/end"), thing: "seedling", grip: gripOf({ side: "left", on: onPart("seedling", "rootGrip"), before: { y: 0.03, z: 0.04 } }), lies: shifted(ground, pot), arrives: 0.8, clear: 0.1, closes: { side: "left", digits: ["Thumb", "Index", "Middle", "Ring"], open: "cupped" }, holds: at("sets/leaves") }),
      ...steadies("guides", "right", at("lays/end"), gripOf({ on: onPart("seedling", "stem"), hold: nearly(50) }), 0.8, "sets/leaves").slice(0, 1), propAct.shapes("pinches", at("lays/end"), "right", FINGERS.pinched, 0.7, at("sets/leaves")),
      propAct.leads("brings", at("lifts/end"), plug, [[worldAt({ x: 0, y: 0.14, z: bed }), 0.8]]), propAct.puts({ id: "sets", from: at("brings/arrival0"), thing: "seedling", on: worldAt({ x: 0, y: -0.06, z: bed }), arrives: 0.6, clear: 0.1, returns: null }),
      ...drawn("left"), ...drawn("right"),
      seen.moved(plug, "brings/arrival0", "sets/contact", { most: -0.18 }, seen.UP),
    ],
  });
}

/** A rod of 2.1 metres in the right hand, above its grip, with the reel below it. */
function rod(): IPlacedModel {
  return loose(AutoMovieArchetypeSpinningRod.create({ location: here(), id: "rod", length: 2.1, maximumLength: 2.4, mass: 0.4, gripDiameter: 0.025, retrieve: 0.75, crank: 0.05 }, 1));
}
const TIP: IAutoMovieFrameReference = onPart("rod", "tip");
const GRIP: IAutoMovieFrameReference = onPart("rod", "grip");

function wields(fingers: Parameters<typeof propAct.shapes>[3], until: Parameters<typeof propAct.shapes>[5]): readonly IAutoMovieStagingStatement[] {
  return [inHand.round("right", "rod", "grip", 0.0125), propAct.shapes("grips", STAGE_START, "right", fingers, 0.2, until)];
}

/** The grip at a place, the rod pointing along one direction and the reel hanging toward another one. */
function rodAt(place: IAutoMovieVector3, along: IAutoMovieVector3, reel: IAutoMovieVector3): IAutoMovieFrameReference {
  // The grip runs up the rod with its `+X`, and its `+Y` looks away from the reel.
  const out: IAutoMovieVector3 = { x: -reel.x, y: -reel.y, z: -reel.z };
  return outAt(place, out, cross(along, out));
}

function cross(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}

/** Drawn back, let go and followed through, each with the place of the grip, the way of the rod and that of the reel. */
const SWINGS = {
  overhead: {
    loaded: rodAt({ x: -0.26, y: 1.72, z: 0.12 }, { x: 0, y: 0.5, z: -0.866 }, { x: 0, y: 0.866, z: 0.5 }), released: rodAt({ x: -0.2, y: 1.62, z: 0.46 }, { x: 0, y: 0.7, z: 0.714 }, { x: 0, y: -0.714, z: 0.7 }),
    followed: rodAt({ x: -0.15, y: 1.35, z: 0.55 }, { x: 0, y: 0.26, z: 0.966 }, { x: 0, y: -0.966, z: 0.26 }), hooked: [40, 70, 50], open: [15, 5, 5],
  },
  sidearm: {
    loaded: rodAt({ x: -0.5, y: 1.2, z: 0.12 }, { x: -0.6, y: 0, z: -0.8 }, AXES.down), released: rodAt({ x: -0.5, y: 1.22, z: 0.4 }, { x: -0.5, y: 0, z: 0.866 }, AXES.down),
    followed: rodAt({ x: -0.15, y: 1.3, z: 0.55 }, { x: 0, y: 0.26, z: 0.966 }, { x: 0, y: -0.966, z: 0.26 }), hooked: [30, 60, 40], open: [10, 8, 5],
  },
} as const;

function casts(style: keyof typeof SWINGS): IStagedCase {
  const { loaded, released, followed, hooked, open } = SWINGS[style];
  const water: IAutoMovieFrameReference = worldAt({ x: 0, y: 0.2, z: 12 });
  const side: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const [drop, lure] = [0.5, onPart("lure", "eye")];
  return companyCase(`outdoor-cast-${style}`, {
    seconds: 3, things: () => [rod(), loose(AutoMovieArchetypeLure.create({ location: here(), id: "lure", length: 0.06, thickness: 0.012, mass: 0.014 }))],
    boxes: [
      softThing.cord({ id: "line", in: TIP, matter: "monofilament", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: -drop, z: 0 }, sites: { top: 0, end: 1 } }),
    ],
    does: () => [
      propAct.joins("line hangs", STAGE_START, { a: onPart("line", "top"), b: TIP, hold: ANYHOW }, at("casts/arrival2")), propAct.joins("lure hangs", STAGE_START, { a: lure, b: onPart("line", "end"), hold: ANYHOW }, null),
      { type: "release", id: "hooks swing", location: here(), during: during(STAGE_START, null), body: "lure", joints: ["frontHook", "rearHook"] },
      seen.apart(lure, TIP, "casts/arrival0", { least: drop - 0.05, most: drop + 0.05 }), seen.past(lure, TIP, seen.AHEAD, "casts/arrival4", { least: drop }),
      // The index keeps the line until the rod comes over.
      ...wields({ ...FINGERS.gripped, Index: hooked }, at("casts/arrival1")), propAct.shapes("lets go", at("casts/arrival1"), "right", { ...FINGERS.gripped, Index: open }, 0.05, null),
      propAct.leads("casts", BEGIN, GRIP, [[loaded, 0.7], [loaded, 0.15], [released, 0.25], [followed, 0.3], [followed, 1]], within(15)),
      playRows("turns", 0.3, [[0, { "chest.twist": 0 }], [0.7, { "chest.twist": -20 }], [0.15, { "chest.twist": -20 }], [0.55, { "chest.twist": 0 }]]), AutoMovieMotionAttention.eyes({ body: "a", id: "looks", location: here(), from: BEGIN, toward: water, arrives: 0.5, lasts: null }),
      seen.past(TIP, GRIP, seen.AHEAD, "casts/arrival0", { most: -0.8 }), seen.past(TIP, GRIP, seen.AHEAD, "casts/arrival2", { least: 0.8 }), seen.past(TIP, GRIP, seen.AHEAD, "casts/arrival3", { least: 1.6 }),
      ...["casts/arrival0", "casts/arrival2"].map((when) => (style === "overhead" ? seen.past(TIP, GRIP, seen.UP, when, { least: 0.8 }) : seen.past(TIP, GRIP, side, when, { least: 0.8 }))),
      seen.apart(GRIP, "rightTemple", ["casts/arrival0", "casts/arrival3"], { least: limbs.metre(0.15) }),
    ],
  });
}

/** The rod over the water, and drawn up from there. */
const READY: IAutoMovieFrameReference = rodAt({ x: -0.12, y: 1.12, z: 0.42 }, { x: 0, y: 0.643, z: 0.766 }, { x: 0, y: -0.766, z: 0.643 });
const RAISED: IAutoMovieFrameReference = rodAt({ x: -0.12, y: 1.25, z: 0.32 }, { x: 0, y: 0.94, z: 0.342 }, { x: 0, y: -0.342, z: 0.94 });

/** The left hand goes round with the knob of the crank through stated turns, and leaves it. */
function cranks(from: IAutoMovieInstantReference, values: readonly [propAct.IReached, ...propAct.IReached[]]): readonly IAutoMovieStagingStatement[] {
  return [
    propAct.shapes("pinches knob", from, "left", FINGERS.pinched, 0.6, at("winds/end")), propAct.home(at("winds/end"), "left", 0.5),
    propAct.drives({ id: "winds", from, join: { a: onPart("rod", "handle"), b: facing(shifted(onPart("a", "leftPalm"), gripOf.PINCH)), hold: ANYHOW }, joint: ["rod", "crank"], arrives: 0.7, values, lasts: 0.05 }),
  ];
}

function reels(): IStagedCase {
  return companyCase("outdoor-reel", {
    seconds: 5.4, things: () => [rod()],
    does: () => [
      ...wields(FINGERS.gripped, null), propAct.leads("readies", BEGIN, GRIP, [[READY, 0.7]], within(12)), ...cranks(at("readies/arrival0", -0.4), [[180, 0.4], [540, 1], [540, 0.25], [540, 0.4], [1260, 1.2]]),
      // The rod twitches and is let down between two spells of winding.
      propAct.leads("twitches", at("winds/value1"), GRIP, [[RAISED, 0.25], [READY, 0.4]], within(12)), propAct.keeps("rests", at("twitches/arrival1"), propAct.comes(GRIP, READY, 0.1, within(12))),
      seen.moved(onPart("rod", "handle"), "winds/contact", "winds/value0", { least: 0.08 }), seen.moved(TIP, "winds/value1", "winds/value2", { least: 0.3 }, seen.UP), seen.moved(TIP, "winds/value2", "winds/value3", { most: -0.3 }, seen.UP),
    ],
  });
}

/** Three times the rod is drawn up against the fish and let down with a turn and a half of the crank, over bent knees. */
function fights(): IStagedCase {
  const [raise, lower, pumps] = [1.1, 0.6, [0, 1, 2]];
  const stops = pumps.flatMap((): readonly propAct.IStop[] => [[RAISED, raise], [READY, lower]]);
  const winds = pumps.flatMap((index): readonly propAct.IReached[] => [[540 * index, raise], [540 * (index + 1), lower]]);
  return bendCase("outdoor-fight-fish", { stands: 0.1, lowers: 0.7, stays: 3 * (raise + lower) + 0.2, rises: 0.6, low: { hips: limbs.legs({ y: -0.09, z: -0.18 }), chest: limbs.legs({ z: -0.22 }), arms: HANGING } }, {
    things: () => [rod()],
    does: () => [
      ...wields(FINGERS.gripped, null), propAct.leads("readies", BEGIN, GRIP, [[READY, 0.8]], within(12)), propAct.leads("pumps", at("set/low"), GRIP, [stops[0]!, ...stops.slice(1)], within(12)), ...cranks(at("set/low", -0.7), [winds[0]!, ...winds.slice(1)]),
      ...pumps.flatMap((index) => [seen.moved(TIP, `pumps/arrival${2 * index}`, `pumps/arrival${2 * index + 1}`, { most: -0.3 }, seen.UP)]), seen.moved("sternum", "set/begin", "set/low", { most: limbs.leg(-0.05) }, seen.AHEAD),
    ],
  });
}
