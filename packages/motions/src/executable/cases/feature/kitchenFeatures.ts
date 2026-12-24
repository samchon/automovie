import {
  AutoMovieArchetypeFood, AutoMovieArchetypeFoodPortion, AutoMovieArchetypeFryingPan, AutoMovieArchetypeKitchenUtensil,
  AutoMovieArchetypeSpoon, AutoMovieArchetypeTableKnife, AutoMovieArchetypeTableware,
} from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTarget, IAutoMovieVector3 } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanKitchen as Kitchen } from "../../../templates/everyday/household/AutoMovieMotionHumanKitchen";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder, actingRests, actingShows } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, owns, point, region, siteAt, TOP, touches, UP, workCase, X } from "./workCase";

const { at, inHand, loose, siteOf, world } = socialActCase;

/** Food is cut, peeled, grated, kneaded, rolled, stirred, swirled, tossed, tasted and plated at a counter. */
export function kitchenFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["pushCut", "mince"] as const).map((style) => dice(style)), rock("", EICHENLAUB), rock("-long", LONG_KNIFE), peel(), grate(), knead(), roll(), stir(), swirl(), flip(), taste(), plate(),
  ];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;
const RIGHT = { x: -1, y: 0, z: 0 } as const;

const { REFERENCE, create } = AutoMovieArchetypeKitchenUtensil;

/** Where a working point is past a place of the world along a direction, by a range of metres. */
function past(
  a: IMotionFeaturePoint, b: IMotionFeaturePoint, along: IAutoMovieVector3,
  during: IMotionFeatureCase.Span, range: { minimum?: number; maximum?: number },
): IMotionFeaturePromise {
  return { type: "past", point: a, of: b, along, during, ...range };
}

const EICHENLAUB = { model: "eichenlaub", gripDiameter: 0.0095 } as const;

/** A blade of 20 cm; the sizes are authored. */
const LONG_KNIFE = { length: 0.32, blade: 0.2, bladeWidth: 0.045, bladeThickness: 0.0025, gripDiameter: 0.0095, mass: 0.18 } as const;

/** The tip stays on the board while the middle of the edge rises by its distance from it, on a short and on a long blade. */
function rock(name: string, sizes: typeof EICHENLAUB | typeof LONG_KNIFE): IMotionFeatureCase {
  const cut = Kitchen.CUTS.rockDice;
  const knife = AutoMovieArchetypeTableKnife.create({ location: LOCATION, id: "knife", ...sizes }, 1);
  /** Metres from the middle of the edge to its tip: half the blade without the round end. */
  const arm: number = "model" in sizes ? 0.125 / 2 - 0.017 : sizes.blade / 2 - sizes.bladeWidth;
  const rise: number = arm * Math.sin(cut.degrees * Math.PI / 180);
  const start = { x: -0.05, z: 0.5 + arm } as const;
  const board: IMotionFeaturePoint = point(start.x, TOP, start.z);
  const edge = siteAt("knife", "face");
  const highest = (from: string, to: string): IMotionFeatureCase.IShare => ({ type: "share", from: actingEvent(from), to: actingEvent(to), share: 0.5 });
  return workCase({
    name: `kitchen-rockDice${name}`,
    props: [BENCH, inHand("knife", knife, "right", "grip")],
    play: Kitchen.diceAndMince({
      hand: "right", knife: "knife", at: world(start.x, TOP, start.z), cut, cuts: 5, feed: 0.04,
      claw: { place: { x: 0.03, y: 0.02, z: -arm }, fingers: { x: -0.5, y: -0.866, z: 0 }, palm: { x: 0.866, y: -0.5, z: 0 } },
      body: { gaze: { target: world(start.x, TOP, start.z), recruit: "head" } },
      pace: { approach: 0.8, cut: 0.4, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("cutting", "cut1", "cut2", "cut3", "cut4", "cuttingLeft"), owns("knife", actingDuring("start", "end")),
      past(siteAt("knife", "tip"), board, UP, actingDuring("cutting", "cuttingLeft"), { minimum: -CLOSE, maximum: CLOSE }),
      past(edge, board, UP, actingAt("cutting", "cut1", "cut2", "cut3", "cut4"), { minimum: -CLOSE, maximum: CLOSE }),
      past(edge, board, UP, { type: "at", instants: [highest("cut1", "cut2"), highest("cut3", "cut4")] }, { minimum: rise - CLOSE, maximum: rise + CLOSE }),
      { type: "travel", point: edge, from: actingEvent("cutting"), to: actingEvent("cuttingLeft"), along: X, minimum: 0.03, maximum: 0.05 },
      { type: "past", point: region("middleTipLeft"), of: edge, along: X, during: actingDuring("cutting", "cuttingLeft"), minimum: 0.015 },
    ],
  });
}

function dice(style: "pushCut" | "mince"): IMotionFeatureCase {
  const cut = Kitchen.CUTS[style];
  const edge = siteAt("knife", "face");
  const start = { x: -0.05, z: 0.5 } as const;
  const board: IMotionFeaturePoint = point(start.x, TOP, start.z);
  /** The middle of the second cut, when the blade is as high as it gets. */
  const between: IMotionFeatureCase.IShare = { type: "share", from: actingEvent("cut1"), to: actingEvent("cut2"), share: 0.5 };
  return workCase({
    name: `kitchen-${style}`,
    props: [BENCH, inHand("knife", AutoMovieArchetypeTableKnife.create({ location: LOCATION, id: "knife", ...EICHENLAUB }, 1), "right", "grip")],
    play: Kitchen.diceAndMince({
      hand: "right", knife: "knife", at: world(start.x, TOP, start.z), cut, cuts: 5, feed: 0.04,
      claw: { place: { x: 0.03, y: 0.02, z: 0 }, fingers: { x: -0.5, y: -0.866, z: 0 }, palm: { x: 0.866, y: -0.5, z: 0 } },
      body: { gaze: { target: world(start.x, TOP, start.z), recruit: "head" } },
      pace: { approach: 0.8, cut: 0.4, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("cutting", "cut1", "cut2", "cut3", "cut4", "cuttingLeft"), owns("knife", actingDuring("start", "end")),
      past(edge, board, UP, actingAt("cutting", "cut1", "cut2", "cut3", "cut4"), { minimum: -CLOSE, maximum: CLOSE }),
      past(edge, board, UP, { type: "at", instants: [between] }, { minimum: 2 * cut.lift - CLOSE }),
      { type: "travel", point: edge, from: actingEvent("cutting"), to: actingEvent("cuttingLeft"), along: X, minimum: 0.03, maximum: 0.05 },
      { type: "travel", point: region("middleTipLeft"), from: actingEvent("cutting"), to: actingEvent("cuttingLeft"), along: X, minimum: 0.03, maximum: 0.05 },
      { type: "past", point: region("middleTipLeft"), of: edge, along: X, during: actingDuring("cutting", "cuttingLeft"), minimum: 0.015 },
      { type: "last", from: actingEvent("cut1"), to: actingEvent("cut3"), minimum: 0.6, maximum: 1 },
    ],
  });
}

/** Two millimetres: the blade and the utensils meet a place through a hand. */
const CLOSE = 0.002;

function apple() {
  return AutoMovieArchetypeFood.create({ location: LOCATION, id: "apple", kind: "apple", model: "medium" }, 1);
}

function peel(): IMotionFeatureCase {
  const seconds: number = 1.8;
  return workCase({
    name: "kitchen-peel",
    props: [
      inHand("peeler", create({ location: LOCATION, id: "peeler", kind: "peeler", ...REFERENCE.peeler }, 1), "right", "grip"),
      inHand("apple", apple(), "left", "grip"),
    ],
    play: Kitchen.peelAndGrate({
      mode: "peel", hand: "right", tool: "peeler", food: "apple", foodSite: "bite", held: facing(0.04, 1.08, 0.34, RIGHT, DOWN),
      scrape: {
        on: siteOf("apple", "bite"), strokes: 3, seconds,
        points: [{ x: 0, y: -0.005, z: -0.02 }, { x: 0, y: 0, z: 0 }, { x: 0, y: -0.005, z: 0.02 }, { x: 0, y: 0.02, z: 0.02 }, { x: 0, y: 0.02, z: -0.02 }],
      },
      turns: { count: 2, site: "grip", seconds: 0.5 }, pace: { approach: 0.8, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("peeling1", "peeling1Left", "peeling2", "peeling2Left"),
      owns("peeler", actingDuring("start", "end")), owns("apple", actingDuring("start", "end")),
      { type: "apart", a: siteAt("peeler", "bladeEdge"), b: siteAt("apple", "bite"), during: actingDuring("peeling1", "peeling1Left"), maximum: 0.032 },
      // A stroke is half gone after two fifths of its points.
      { type: "apart", a: siteAt("peeler", "bladeEdge"), b: siteAt("apple", "bite"), during: actingAt("peeling1", "peeling2"), minimum: 0.018, maximum: 0.024 },
      past(siteAt("apple", "grip"), siteAt("peeler", "grip"), X, actingDuring("peeling1", "peeling2Left"), { minimum: 0.05 }),
    ],
  });
}

function grate(): IMotionFeatureCase {
  const face = siteAt("grater", "grateFace");
  return workCase({
    name: "kitchen-grate",
    props: [
      BENCH, loose("grater", create({ location: LOCATION, id: "grater", kind: "grater", ...REFERENCE.grater }, 1), at(0.02, TOP, 0.5, -90)),
      inHand("apple", apple(), "right", "grip"),
    ],
    play: Kitchen.peelAndGrate({
      mode: "grate", hand: "right", tool: "grater", food: "apple", foodSite: "bite",
      scrape: { on: siteOf("grater", "grateFace"), points: [{ x: 0, y: 0, z: -0.05 }, { x: 0, y: 0, z: 0.05 }], strokes: 4, seconds: 2.4 },
      pace: { approach: 0.8, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("grating", "gratingLeft"), gripsOn("left", "grater", "topHandle", "grating", "gratingLeft"), owns("apple", actingDuring("start", "end")),
      past(siteAt("apple", "bite"), face, RIGHT, actingDuring("grating", "gratingLeft"), { minimum: -CLOSE, maximum: CLOSE }),
      goesTo("apple", "bite", "grating", "gratingLeft", DOWN, 0.09),
      { type: "travel", point: face, from: actingEvent("start"), to: actingEvent("end"), maximum: CLOSE },
      touches("left", "grater", false, actingAt("end")),
    ],
  });
}

function knead(): IMotionFeatureCase {
  const both = (y: number, z: number, spread: number): Record<"left" | "right", IAutoMovieMotionFrameTarget> => ({
    left: world(spread, TOP + y, z), right: world(-spread, TOP + y, z),
  });
  return workCase({
    name: "kitchen-knead", props: [BENCH],
    play: Kitchen.kneadAndRollDough({
      mode: "knead", steps: { pushed: both(0.03, 0.55, 0.05), folded: both(0.06, 0.41, 0.05), turned: both(0.06, 0.42, 0.09) },
      rounds: 2, leanDegrees: 25, pace: { push: 0.5, fold: 0.4, turn: 0.4, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("pushed1", "folded1", "turned1", "pushed2", "folded2", "turned2"),
      ...(["palmLeft", "palmRight"] as const).flatMap((palm): readonly IMotionFeaturePromise[] => [1, 2].flatMap((round): readonly IMotionFeaturePromise[] => [
        { type: "past", point: region(palm), of: point(0, TOP, 0.55), along: UP, during: actingAt(`pushed${round}`), minimum: 0.02, maximum: 0.04 },
        { type: "travel", point: region(palm), from: actingEvent(`pushed${round}`), to: actingEvent(`folded${round}`), along: BACK, minimum: 0.1 },
      ])),
      { type: "travel", point: region("sternum"), from: actingEvent("start"), to: actingEvent("pushed1"), along: AHEAD, minimum: 0.04 },
      { type: "travel", point: region("sternum"), from: actingEvent("pushed1"), to: actingEvent("folded1"), along: BACK, minimum: 0.04 },
    ],
  });
}

function roll(): IMotionFeatureCase {
  return workCase({
    name: "kitchen-roll-dough",
    props: [BENCH, loose("pin", create({ location: LOCATION, id: "pin", kind: "rollingPin", ...REFERENCE.rollingPin }, 1), at(0, TOP, 0.46))],
    play: Kitchen.kneadAndRollDough({
      mode: "roll", pin: "pin", on: world(0, TOP, 0.46), taken: at(0, 0, 0), far: at(0, 0, 0.14), near: at(0, 0, -0.04), rounds: 2, leanDegrees: 15,
      pace: { reach: 0.8, out: 0.6, in: 0.5 },
    }),
    promises: [
      actingOrder("rolling", "out1", "in1", "out2"),
      gripsOn("left", "pin", "leftHandle", "rolling", "end"), gripsOn("right", "pin", "rightHandle", "rolling", "end"),
      goesTo("pin", "barrel", "rolling", "out1", AHEAD, 0.13), goesTo("pin", "barrel", "out1", "in1", BACK, 0.17),
      { type: "travel", point: siteAt("pin", "barrel"), from: actingEvent("rolling"), to: actingEvent("out1"), measure: "height", minimum: -CLOSE, maximum: CLOSE },
      { type: "travel", point: region("sternum"), from: actingEvent("rolling"), to: actingEvent("out1"), along: AHEAD, minimum: 0.03 },
    ],
  });
}

function pan(frame: ReturnType<typeof at>) {
  return loose("pan", AutoMovieArchetypeFryingPan.create({ location: LOCATION, id: "pan", ...AutoMovieArchetypeFryingPan.REFERENCE }, 1), frame);
}

function stir(): IMotionFeatureCase {
  const middle = { x: -0.02, y: TOP + 0.015, z: 0.66 } as const;
  const tip = siteAt("spatula", "workingFace");
  const quarter = (share: number): IMotionFeatureCase.IShare => ({ type: "share", from: actingEvent("stirring"), to: actingEvent("stirringLeft"), share });
  return workCase({
    name: "kitchen-stir",
    // The handle of the pan points to the left hand.
    props: [BENCH, pan(at(middle.x, TOP, middle.z, 135)), inHand("spatula", create({ location: LOCATION, id: "spatula", kind: "spatula", ...REFERENCE.spatula }, 1), "right", "grip")],
    play: Kitchen.sauteAndFlipPan({
      mode: "stir", hand: "right", utensil: "spatula", tip: "workingFace", attitude: { forward: { x: 0, y: -0.7, z: 0.714 }, up: { x: 0, y: 0.714, z: 0.7 } },
      round: { about: world(middle.x, TOP + 0.05, middle.z), radius: 0.04, turns: 3, seconds: 2.4 }, vessel: "pan", handle: "handle",
      pace: { approach: 0.8, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("stirring", "stirringLeft"), owns("spatula", actingDuring("start", "end")), gripsOn("left", "pan", "handle", "stirring", "stirringLeft"),
      { type: "apart", a: tip, b: point(middle.x, TOP + 0.05, middle.z), during: actingDuring("stirring", "stirringLeft"), minimum: 0.038, maximum: 0.042 },
      // Half a round apart, over the breadth of the circle.
      { type: "travel", point: tip, from: quarter(1 / 3), to: quarter(1 / 2), along: BACK, minimum: 0.07 },
      { type: "travel", point: siteAt("pan", "cookingSurface"), from: actingEvent("start"), to: actingEvent("end"), maximum: CLOSE },
    ],
  });
}

/** A pan on the counter, its handle to the performer. */
const HOB = at(-0.1, TOP, 0.68, 180);
const ON_HOB = world(-0.1, TOP + AutoMovieArchetypeFryingPan.REFERENCE.wallThickness, 0.68, 180);

function swirl(): IMotionFeatureCase {
  const centre = point(-0.1, TOP + 0.05, 0.64);
  const share = (of: number): IMotionFeatureCase.IShare => ({ type: "share", from: actingEvent("swirling"), to: actingEvent("swirlingLeft"), share: of });
  return workCase({
    name: "kitchen-swirl-pan", props: [BENCH, pan(HOB)],
    play: Kitchen.sauteAndFlipPan({
      mode: "swirl", hand: "right", pan: "pan", round: { about: world(-0.1, TOP + 0.05, 0.64, 180), radius: 0.04, turns: 2, seconds: 2 },
      rest: { type: "rest", on: { type: "world", transform: HOB } }, pace: { reach: 0.8, way: 0.6, withdraw: 0.5 },
    }),
    promises: [
      actingOrder("panTaken", "swirling", "swirlingLeft", "panPlaced"), gripsOn("right", "pan", "handle", "panTaken", "panPlaced"),
      { type: "apart", a: siteAt("pan", "cookingSurface"), b: centre, during: actingDuring("swirling", "swirlingLeft"), minimum: 0.038, maximum: 0.042 },
      { type: "travel", point: siteAt("pan", "cookingSurface"), from: share(1 / 8), to: share(3 / 8), minimum: 0.07 },
      { type: "travel", point: siteAt("pan", "cookingSurface"), from: actingEvent("panTaken"), to: actingEvent("panPlaced"), maximum: CLOSE },
      touches("right", "pan", false, actingAt("end")),
    ],
  });
}

function flip(): IMotionFeatureCase {
  const { dipped, snapped, caught } = Kitchen.FLIP;
  const middle = siteAt("pan", "cookingSurface");
  return workCase({
    name: "kitchen-flip-pan", props: [BENCH, pan(HOB)],
    play: Kitchen.sauteAndFlipPan({
      mode: "flip", hand: "right", pan: "pan", stove: ON_HOB, toss: Kitchen.FLIP, tosses: 2,
      rest: { type: "rest", on: { type: "world", transform: HOB } }, pace: { reach: 0.8, way: 0.6, withdraw: 0.5 },
    }),
    promises: [
      actingOrder("panTaken", "dipped1", "snapped1", "caught1", "dipped2", "snapped2", "caught2", "panPlaced"),
      gripsOn("right", "pan", "handle", "panTaken", "panPlaced"),
      ...[1, 2].flatMap((round): readonly IMotionFeaturePromise[] => [
        goesTo("pan", "cookingSurface", `dipped${round}`, `snapped${round}`, UP, snapped.up - dipped.up - CLOSE),
        goesTo("pan", "cookingSurface", `dipped${round}`, `snapped${round}`, BACK, dipped.ahead - snapped.ahead - CLOSE),
        goesTo("pan", "cookingSurface", `snapped${round}`, `caught${round}`, DOWN, snapped.up - caught.up - CLOSE),
        // The far edge dips first: the handle, on the near side, is then higher over the middle than after the snap.
        past(siteAt("pan", "handle"), middle, UP, actingAt(`dipped${round}`), { minimum: 0.08 }),
        past(siteAt("pan", "handle"), middle, UP, actingAt(`snapped${round}`), { maximum: 0 }),
        { type: "last", from: actingEvent(`dipped${round}`), to: actingEvent(`snapped${round}`), maximum: 0.25 },
      ]),
      { type: "travel", point: middle, from: actingEvent("panTaken"), to: actingEvent("panPlaced"), maximum: CLOSE },
    ],
  });
}

function taste(): IMotionFeatureCase {
  /** The bowl up and the handle out to the right hand. */
  const hand = { x: -0.8, y: 0, z: 0.6 } as const;
  const lips = (before: number, below: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", y: { metres: -below }, z: { metres: before }, facing: { y: UP, z: hand },
  });
  const bowl = siteAt("spoon", "face");
  return workCase({
    name: "kitchen-taste",
    props: [
      BENCH, pan(at(-0.1, TOP, 0.7)),
      inHand("spoon", AutoMovieArchetypeSpoon.create({ location: LOCATION, id: "spoon", length: 0.15, bowl: 0.04, gripDiameter: 0.0095, mass: 0.04 }), "right", "grip"),
    ],
    play: Kitchen.tasteAndPlate({
      mode: "taste", hand: "right", utensil: "spoon", bowl: "face",
      places: {
        dipped: facing(-0.1, TOP + 0.02, 0.62, UP, { x: -0.35, y: 0.6, z: -0.72 }), raised: facing(-0.04, 1.25, 0.36, UP, hand),
        cooled: lips(0.08, 0.02), tasted: lips(0.012, 0), judged: facing(-0.08, 1.2, 0.36, UP, hand),
      },
      catch: { upMetres: -0.09, fingers: { x: -1, y: 0, z: 0 }, palm: UP }, blow: { face: Kitchen.BLOW, seconds: 0.9 },
      verdict: { seconds: 0.6, angles: { head: [12, 0, 0] } }, pace: { dip: 0.8, raise: 0.8, near: 0.5, sip: 0.5, lower: 0.6, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("dipped", "raised", "cooled", "cooledLeft", "tasted", "tastedLeft", "judged", "judgedLeft"), owns("spoon", actingDuring("start", "end")),
      goesTo("spoon", "face", "dipped", "raised", UP, 0.28),
      { type: "apart", a: bowl, b: region("mouth"), during: actingAt("cooled"), minimum: 0.06, maximum: 0.1 },
      { type: "apart", a: bowl, b: region("mouth"), during: actingAt("tasted"), maximum: 0.02 },
      { type: "apart", a: bowl, b: region("mouth"), during: actingAt("judged"), minimum: 0.12 },
      past(bowl, region("palmLeft"), UP, actingDuring("raised", "tasted"), { minimum: 0.05, maximum: 0.13 }),
      actingShows("mouthPucker", "cooled", 0.6), actingRests("mouthPucker", "tasted"),
      { type: "bend", bone: "head", axis: "flexion", since: actingEvent("tastedLeft"), during: actingAt("judged"), minimum: 8 },
    ],
  });
}

function plate(): IMotionFeatureCase {
  const spot = { x: -0.02, z: 0.54 } as const;
  /** The blade ahead and to the left, over the plate by some metres. */
  const over = (y: number, back: number = 0): IAutoMovieMotionFrameTarget => facing(spot.x - back, TOP + y, spot.z - back, UP, { x: 0.6, y: 0, z: 0.8 });
  const dish = AutoMovieArchetypeTableware.create({ location: LOCATION, id: "plate", kind: "plate", model: "dinnerPlate" }, 1);
  return workCase({
    name: "kitchen-plate-and-garnish",
    props: [
      BENCH, loose("plate", dish, at(spot.x, TOP, spot.z)),
      inHand("spatula", create({ location: LOCATION, id: "spatula", kind: "spatula", ...REFERENCE.spatula }, 1), "right", "grip"),
      {
        ...loose("piece", AutoMovieArchetypeFoodPortion.create({ location: LOCATION, id: "piece", kind: "piece" }), at(0, 0, 0)),
        mounted: { prop: "spatula", point: "workingFace", offset: at(0, 0, 0) },
      },
    ],
    play: Kitchen.tasteAndPlate({
      mode: "plate", hand: "right", utensil: "spatula", bowl: "workingFace", food: "piece", plate: { prop: "plate", site: "top" },
      places: { over: over(0.14), laid: over(0.03), cleared: over(0.14, 0.12) },
      garnish: {
        at: { from: { frame: siteOf("plate", "top") }, outMetres: 0.02, upMetres: 0.15, fingers: { x: -0.4, y: -0.9, z: 0.17 }, palm: { x: -0.9, y: 0.4, z: 0 } },
        to: { from: { frame: siteOf("plate", "top") }, outMetres: -0.02, upMetres: 0.15, fingers: { x: -0.4, y: -0.9, z: 0.17 }, palm: { x: -0.9, y: 0.4, z: 0 } },
        count: 3, pace: { reach: 0.8, cycle: 0.5 },
      },
      pace: { over: 0.9, lay: 0.6, clear: 0.5, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("over", "laid", "cleared", "strewn"), owns("spatula", actingDuring("start", "end")),
      { type: "apart", a: siteAt("piece", "base"), b: siteAt("spatula", "workingFace"), during: actingDuring("start", "laid"), maximum: CLOSE },
      { type: "apart", a: siteAt("piece", "base"), b: siteAt("plate", "top"), during: actingDuring("laid", "end"), maximum: 0.03 },
      { type: "apart", a: siteAt("piece", "base"), b: siteAt("spatula", "workingFace"), during: actingAt("cleared"), minimum: 0.1 },
      { type: "past", point: region("indexPadLeft"), of: siteAt("plate", "top"), along: UP, during: actingAt("strewn"), minimum: 0.1, maximum: 0.2 },
      { type: "apart", a: region("indexPadLeft"), b: siteAt("plate", "top"), on: "floor", during: actingAt("strewn"), maximum: 0.05 },
    ],
  });
}

const LOCATION = here();
