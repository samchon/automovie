import {
  AutoMovieArchetypeGardenTool, AutoMovieArchetypeShovel, AutoMovieArchetypeSpinningRod,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanOutdoor as Outdoor } from "../../../templates/everyday/tasks/AutoMovieMotionHumanOutdoor";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, facing, goesTo, gripsOn, owns, point, region, siteAt, UP, workCase, X } from "./workCase";

const { at, inHand, loose, siteOf, world } = socialActCase;

/** A bed is dug and planted at the feet, and a rod is cast, wound and pumped over water ahead. */
export function outdoorFeatures(): readonly IMotionFeatureCase[] {
  return [dig(), plant(), cast("overhead"), cast("sidearm"), reel(), fight()];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

function dig(): IMotionFeatureCase {
  const stand = at(-0.1, 0, 0.46);
  /** The loaded shovel level at the hip, and the same after the turn to the left. */
  const loaded = at(-0.2, 0.35, 0.92, -48, X);
  const swung: IAutoMovieMotionFrameTarget = { type: "offset", of: world(0, 0, 0, 60), transform: loaded };
  const scoop: Outdoor.IScoop = {
    onSoil: stand, sunk: at(-0.1, -0.2, 0.46), pried: at(-0.1, -0.17, 0.5, -16, X), lifted: loaded,
    swung, dumped: { type: "offset", of: swung, transform: at(0, 0, 0, 60) }, turn: 60,
  };
  return workCase({
    name: "outdoor-shovel-dig",
    props: [loose("shovel", AutoMovieArchetypeShovel.create({
      location: LOCATION, id: "shovel", width: 0.22, length: 1.12, crossbar: 0.11, shaftDiameter: 0.035, mass: 2.3,
    }, 1), stand)],
    play: Outdoor.gardenDigAndPlant({
      type: "shovelDig", shovel: "shovel", hand: "right", lower: 0.2, reach: 0.8, foot: "right",
      // The top of the blade, beside the shaft.
      tread: { type: "offset", of: siteOf("shovel", "face"), transform: at(-0.06, -0.29, 0, 180, X) },
      stance: world(-0.1, 0, 0.1), lift: 0.08, weight: 0.6, frame: world(0, 0, 0),
      scoops: [scoop, scoop], bend: { knees: 45, pitch: 25 },
      pace: { set: 0.9, step: 0.5, drive: 0.5, pry: 0.7, lift: 0.9, swing: 0.8, tip: 0.4, shake: 0.3 }, rest: stand,
    }),
    promises: [
      actingOrder("shovelHeld", "onSoil1", "trodden1", "sunk1", "footBack1", "pried1", "lifted1", "swung1", "dumped1", "onSoil2", "sunk2", "dumped2"),
      ...[1, 2].flatMap((i): readonly IMotionFeaturePromise[] => [
        { type: "contact", part: "rightFoot", with: "shovel", open: true, during: actingDuring(`trodden${i}`, `sunk${i}`) },
        { type: "contact", part: "rightFoot", with: "shovel", open: false, during: actingDuring(`footBack${i}`, `dumped${i}`) },
        { type: "contact", part: "leftFoot", open: true, during: actingDuring(`onSoil${i}`, `dumped${i}`) },
        goesTo("shovel", "face", `trodden${i}`, `sunk${i}`, DOWN, 0.18),
        goesTo("shovel", "grip", `footBack${i}`, `pried${i}`, BACK, 0.2),
        goesTo("shovel", "face", `pried${i}`, `lifted${i}`, UP, 0.45),
        goesTo("shovel", "face", `lifted${i}`, `swung${i}`, X, 0.6),
        // The back of the blade looks down under the load, 42 degrees off as the shaft slants, and 68 once it has rolled.
        { type: "faces", point: siteAt("shovel", "shaft"), toward: DOWN, during: actingAt(`swung${i}`), maximum: 47 },
        { type: "faces", point: siteAt("shovel", "shaft"), toward: DOWN, during: actingAt(`dumped${i}`), minimum: 60 },
        { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: actingAt(`pried${i}`), minimum: 35 },
      ]),
      gripsOn("right", "shovel", "grip", "shovelHeld", "end"),
      { type: "end", base: "standing" },
    ],
  });
}

function plant(): IMotionFeatureCase {
  const { REFERENCE, create } = AutoMovieArchetypeGardenTool;
  const beside = at(-0.24, 0, 0.42);
  const pot = at(0.28, 0, 0.5);
  /** The inside of the scoop, its tip ahead and down or level with a load. */
  const biting = facing(-0.02, 0.01, 0.6, { x: 0, y: 0.6, z: 0.8 }, { x: 0, y: -0.8, z: 0.6 });
  const sunk = facing(-0.02, -0.05, 0.62, { x: 0, y: 0.8, z: 0.6 }, { x: 0, y: -0.6, z: 0.8 });
  const level = facing(-0.02, 0.12, 0.6, UP, AHEAD);
  const heaped = facing(-0.22, 0.12, 0.64, { x: -0.8, y: -0.6, z: 0 }, AHEAD);
  return workCase({
    name: "outdoor-plant-seedling",
    before: [Everyday.kneel({ kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hands: 0.5, hold: 0.3, rise: false, posture: "entered" })],
    props: [
      loose("trowel", create({ location: LOCATION, id: "trowel", kind: "handTrowel", ...REFERENCE.handTrowel }), beside),
      loose("seedling", create({ location: LOCATION, id: "seedling", kind: "seedlingPlug", ...REFERENCE.seedlingPlug }), pot),
    ],
    play: Outdoor.gardenDigAndPlant({
      type: "plantSeedling", hand: "right", bow: 35,
      dig: {
        trowel: "trowel", reach: 0.8, way: 0.6, withdraw: 0.3, rest: { type: "rest", on: { type: "world", transform: beside } },
        strokes: [
          { name: "bitten", blade: biting, seconds: 0.6 }, { name: "scooped", blade: sunk, seconds: 0.4 },
          { name: "raised", blade: level, seconds: 0.5 }, { name: "heaped", blade: heaped, seconds: 0.5 },
        ],
      },
      plant: {
        seedling: "seedling", under: "left", over: at(0, 0.14, 0.6), set: at(0, -0.06, 0.6), frame: world(0, 0, 0), reach: 0.8, way: 0.8, lower: 0.6,
      },
      firm: { bed: world(0, 0.01, 0.6), from: 0.18, to: 0.08, press: 0.015, reach: 0.4, draw: 0.7, push: 0.4, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("trowelTaken", "bitten", "scooped", "raised", "heaped", "trowelPlaced", "plantHeld", "plantOver", "planted", "drawing", "drawn", "firmed"),
      gripsOn("right", "trowel", "grip", "trowelTaken", "trowelPlaced"),
      goesTo("trowel", "scoopBlade", "bitten", "scooped", DOWN, 0.05), goesTo("trowel", "scoopBlade", "scooped", "raised", UP, 0.15),
      gripsOn("left", "seedling", "rootGrip", "plantHeld", "planted"), gripsOn("right", "seedling", "stem", "plantHeld", "planted"),
      { type: "travel", point: siteAt("seedling", "stem"), from: actingEvent("plantOver"), to: actingEvent("planted"), along: DOWN, minimum: 0.18 },
      { type: "travel", point: region("palmLeft"), from: actingEvent("drawing"), to: actingEvent("drawn"), along: { x: -1, y: 0, z: 0 }, minimum: 0.08 },
      { type: "travel", point: region("palmRight"), from: actingEvent("drawing"), to: actingEvent("drawn"), along: X, minimum: 0.08 },
      ...(["palmLeft", "palmRight"] as const).map((palm): IMotionFeaturePromise => ({
        type: "travel", point: region(palm), from: actingEvent("drawn"), to: actingEvent("firmed"), along: DOWN, minimum: 0.012,
      })),
    ],
  });
}

/** A rod of 2.1 metres in the right hand. */
function rod() {
  return inHand("rod", AutoMovieArchetypeSpinningRod.create({
    location: LOCATION, id: "rod", length: 2.1, maximumLength: 2.4, mass: 0.4, gripDiameter: 0.025, retrieve: 0.75, crank: 0.05,
  }, 1), "right", "grip", { crank: 0 });
}

const WATER = [0, 0.2, 12] as const;

function cast(style: keyof typeof Outdoor.SWINGS): IMotionFeatureCase {
  const across = { x: -1, y: 0, z: 0 } as const;
  /** The second one hooks the line with a finger of its own. */
  const finger: Outdoor.ILineFinger | undefined = style === "overhead" ? undefined : { hooked: [30, 60, 40], open: [10, 8, 5] };
  const { hooked, open } = finger ?? Outdoor.LINE_FINGER;
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  const bent = (event: string, degrees: number): IMotionFeaturePromise => ({
    type: "bend", bone: "rightIndexIntermediate", axis: "flexion", during: actingAt(event), minimum: degrees - slack, maximum: degrees + slack,
  });
  return workCase({
    name: `outdoor-cast-${style}`, props: [rod()],
    play: Outdoor.fishingCastAndReel({
      type: "cast", rod: "rod", hand: "right", swing: Outdoor.SWINGS[style], target: world(...WATER), turn: -20,
      ...(finger === undefined ? {} : { finger }),
      pace: { back: 0.7, wait: 0.15, snap: 0.25, follow: 0.3, watch: 1 },
    }),
    promises: [
      actingOrder("loaded", "released", "followed"), owns("rod", actingDuring("start", "end")),
      // The index is around the line until the snap and off it from the release on.
      bent("loaded", hooked[1]), bent("released", open[1]),
      // Drawn back behind the body, then over it to the water.
      { type: "past", point: siteAt("rod", "tip"), of: siteAt("rod", "grip"), along: BACK, minimum: 0.8, during: actingAt("loaded") },
      { type: "past", point: siteAt("rod", "tip"), of: siteAt("rod", "grip"), along: AHEAD, minimum: 0.8, during: actingAt("released") },
      { type: "past", point: siteAt("rod", "tip"), of: siteAt("rod", "grip"), along: AHEAD, minimum: 1.7, during: actingAt("followed") },
      style === "overhead"
        ? { type: "past", point: siteAt("rod", "tip"), of: siteAt("rod", "grip"), along: UP, minimum: 1.4, during: actingAt("loaded", "released") }
        : { type: "past", point: siteAt("rod", "tip"), of: siteAt("rod", "grip"), along: across, minimum: 0.8, during: actingAt("loaded", "released") },
      { type: "apart", a: siteAt("rod", "grip"), b: region("templeRight"), during: actingDuring("loaded", "followed"), minimum: 0.2 },
      { type: "last", from: actingEvent("loaded"), to: actingEvent("released"), maximum: 0.45 },
      { type: "aim", bone: "head", at: point(...WATER), during: actingAt("followed") },
    ],
  });
}

/** The rod at 40 degrees over the water, and drawn up or let down from there. */
const READY = { out: 0.7, up: -0.5, ahead: 1.05, y: { x: 0, y: -0.766, z: 0.643 }, z: X } as const satisfies Outdoor.Place;
const RAISED = { out: 0.7, up: -0.25, ahead: 0.85, y: { x: 0, y: -0.342, z: 0.94 }, z: X } as const satisfies Outdoor.Place;

/** The knob goes once around with the hand on it: half a turn is the breadth of its circle. */
function cranks(from: string, to: string): readonly IMotionFeaturePromise[] {
  return [
    gripsOn("left", "rod", "handle", from, to),
    { type: "apart", a: siteAt("rod", "handle"), b: siteAt("rod", "crank"), during: actingDuring(from, to), minimum: 0.045, maximum: 0.075 },
  ];
}

function reel(): IMotionFeatureCase {
  return workCase({
    name: "outdoor-reel", props: [rod()],
    play: Outdoor.fishingCastAndReel({
      type: "reel", rod: "rod", hand: "right", ready: READY, reach: 0.7, settle: 0.2, withdraw: 0.5,
      legs: [
        { name: "half", degrees: 180, seconds: 0.4 }, { name: "wound", degrees: 540, seconds: 1 },
        { name: "twitched", grip: RAISED, seconds: 0.25 }, { name: "eased", grip: READY, seconds: 0.4 }, { name: "rewound", degrees: 720, seconds: 1.2 },
      ],
    }),
    promises: [
      actingOrder("crankHeld", "half", "wound", "twitched", "eased", "rewound", "crankLeft"),
      ...cranks("crankHeld", "rewound"),
      { type: "travel", point: siteAt("rod", "handle"), from: actingEvent("crankHeld"), to: actingEvent("half"), minimum: 0.08 },
      { type: "travel", point: siteAt("rod", "tip"), from: actingEvent("wound"), to: actingEvent("twitched"), measure: "height", minimum: 0.3 },
      { type: "travel", point: siteAt("rod", "tip"), from: actingEvent("twitched"), to: actingEvent("eased"), measure: "height", maximum: -0.3 },
      { type: "past", point: siteAt("rod", "tip"), of: siteAt("rod", "grip"), along: UP, minimum: 0.95, during: actingDuring("crankHeld", "rewound") },
      owns("rod", actingDuring("start", "end")),
    ],
  });
}

function fight(): IMotionFeatureCase {
  return workCase({
    name: "outdoor-fight-fish", props: [rod()],
    play: Outdoor.fishingCastAndReel({
      type: "fightFish", rod: "rod", hand: "right", ready: READY, reach: 0.7, settle: 0.2, withdraw: 0.6,
      brace: { lean: 12, knees: 30 }, raised: RAISED, lowered: READY, pumps: 3, seconds: { raise: 1.1, lower: 0.6 }, degrees: 540,
    }),
    promises: [
      actingOrder("crankHeld", "raised1", "lowered1", "raised2", "lowered2", "raised3", "lowered3", "crankLeft"),
      ...cranks("crankHeld", "lowered3"),
      ...[1, 2, 3].flatMap((i): readonly IMotionFeaturePromise[] => [
        { type: "travel", point: siteAt("rod", "tip"), from: actingEvent(`raised${i}`), to: actingEvent(`lowered${i}`), measure: "height", maximum: -0.3 },
        { type: "travel", point: region("sternum"), from: actingEvent("start"), to: actingEvent(`raised${i}`), along: BACK, minimum: 0.05 },
        { type: "bend", bone: "leftLowerLeg", axis: "flexion", minimum: 22, during: actingAt(`raised${i}`) },
      ]),
    ],
  });
}

const LOCATION = here();
