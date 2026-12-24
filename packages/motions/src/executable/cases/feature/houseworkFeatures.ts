import {
  AutoMovieArchetypeBed, AutoMovieArchetypeBlanket, AutoMovieArchetypeBroom, AutoMovieArchetypeCleaning, AutoMovieArchetypeGarmentStorage, AutoMovieArchetypeIroningSet,
  AutoMovieArchetypeMirror, AutoMovieArchetypeMop, AutoMovieArchetypePillow, AutoMovieArchetypeStageJacket, AutoMovieArchetypeTableware,
  AutoMovieArchetypeVacuumCleaner, AutoMovieArchetypeWateringCan, AutoMovieArchetypeWindow, AutoMovieArchetypeWindowCovering,
} from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanHousehold as Household } from "../../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanSurfaceTasks as Surface } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSurfaceTasks";
import { AutoMovieMotionHumanUtensilTasks } from "../../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, owns, point, region, siteAt, still, TOP, touches, UP, workCase, X } from "./workCase";

const { at, fixture, inHand, loose, siteOf, world } = socialActCase;

/** Dishes, a bed, laundry, plants, curtains, blinds, a window, a mirror, a pane and a floor are seen to. */
export function houseworkFeatures(): readonly IMotionFeatureCase[] {
  return [
    dishes(), dishKept(), bed(), corner(), hang(), iron(), water(), waterHeld(), curtains("housework-curtains", "curtain"),
    curtains("housework-curtains-stated", { articulation: "track", handle: "leftDrawEdge", opposite: "rightDrawEdge" }), wand(), tilt(), lift(), sash(),
    mirror(), columns(), wiped("mop"), wiped("sweep"), vacuuming(),
  ];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;
const RIGHT = { x: -1, y: 0, z: 0 } as const;

/** Two millimetres: the props meet a place through a hand. */
const CLOSE = 0.002;

/** An instant this share of the way from one event to another. */
function part(from: string, to: string, share: number): IMotionFeatureCase.IShare {
  return { type: "share", from: actingEvent(from), to: actingEvent(to), share };
}

function dishes(): IMotionFeatureCase {
  /** The top of the plate up and toward the performer, its left rim to the left hand. */
  const shown = (x: number, y: number, z: number): IAutoMovieMotionFrameTarget =>
    facing(x, y, z, { x: 0, y: 0.7, z: -0.7 }, { x: 0, y: 0.7, z: 0.7 });
  const beside = (x: number): IAutoMovieMotionFrameTarget => ({ type: "proportional", of: siteOf("plate", "top"), x: { metres: x } });
  const top = siteAt("plate", "top");
  const under = siteAt("plate", "underside");
  const sponge = siteAt("sponge", "face");
  const towel = siteAt("towel", "face");
  const rest = at(0.2, TOP, 0.55);
  const lay = at(-0.25, TOP, 0.66);
  return workCase({
    name: "housework-dishes",
    props: [
      BENCH,
      inHand("plate", AutoMovieArchetypeTableware.create({ location: LOCATION, id: "plate", kind: "plate", model: "dinnerPlate" }, 1), "left", "leftRim"),
      inHand("sponge", AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "sponge", kind: "sponge", mass: 0.02 }, 1), "right", "grip"),
      loose("towel", AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "towel", kind: "cloth" }, 1), lay),
    ],
    play: Household.washAndDryDishes({
      dish: "plate", sponge: "sponge", hand: "right",
      faces: [
        { site: "top", held: shown(0.04, 1.08, 0.42), radius: 0.05, turns: 3, seconds: 1.8 },
        // The underside to the right hand, over the rim that the left hand keeps.
        {
          site: "underside", held: facing(0, 1.1, 0.36, { x: -0.8, y: -0.3, z: 0.5 }, { x: 0, y: -0.857, z: -0.514 }),
          radius: 0.04, turns: 2, seconds: 1.4,
        },
      ],
      rinse: { held: shown(0.04, 1.02, 0.5), seconds: 0.8 },
      dry: {
        towel: "towel", grip: "grip", face: "face", held: shown(0.04, 1.08, 0.42), from: beside(0.05), to: beside(-0.05), count: 3,
        rests: { sponge: { type: "rest", on: world(-0.3, TOP, 0.48) }, towel: { type: "rest", on: { type: "world", transform: lay } } },
        pace: { leave: 0.7, clear: 0.4, reach: 0.6, raise: 0.8, wipe: 2.1, lower: 0.8, withdraw: 0.5 },
      },
      rest: { type: "rest", on: { type: "world", transform: rest } }, pace: { approach: 0.9, turn: 0.7, lower: 0.8, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("scrubbed1", "scrubbed2", "rinsing", "wiping", "dishPlaced"),
      { type: "apart", a: sponge, b: top, during: actingDuring("scrubbed1", "scrubbed1Left"), minimum: 0.05 - CLOSE, maximum: 0.05 + CLOSE },
      { type: "apart", a: sponge, b: under, during: actingDuring("scrubbed2", "scrubbed2Left"), minimum: 0.04 - CLOSE, maximum: 0.04 + CLOSE },
      // Half a round apart, over the breadth of the circle.
      { type: "travel", point: sponge, from: part("scrubbed1", "scrubbed1Left", 1 / 3), to: part("scrubbed1", "scrubbed1Left", 1 / 2), minimum: 0.09 },
      { type: "apart", a: top, b: point(0.04, 1.02, 0.5), during: actingAt("rinsing"), maximum: 2 * CLOSE },
      { type: "apart", a: towel, b: top, during: actingDuring("wiping", "wipingLeft"), maximum: 0.05 + CLOSE },
      { type: "travel", point: towel, from: actingEvent("wiping"), to: part("wiping", "wipingLeft", 1 / 6), minimum: 0.09 },
      owns("plate", actingDuring("start", "dishDown")), touches("right", "sponge", false, actingDuring("wiping", "end")),
      still("plate", "top", "dishPlaced", "end"), touches("left", "plate", false, actingAt("end")),
    ],
  });
}

/** One face is scrubbed and nothing else: the hands keep the plate and the sponge. */
function dishKept(): IMotionFeatureCase {
  const top = siteAt("plate", "top");
  return workCase({
    name: "housework-dish-kept",
    props: [
      inHand("plate", AutoMovieArchetypeTableware.create({ location: LOCATION, id: "plate", kind: "plate", model: "dinnerPlate" }, 1), "left", "leftRim"),
      inHand("sponge", AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "sponge", kind: "sponge", mass: 0.02 }, 1), "right", "grip"),
    ],
    play: Household.washAndDryDishes({
      dish: "plate", sponge: "sponge", hand: "right",
      faces: [{ site: "top", held: facing(0.04, 1.08, 0.42, { x: 0, y: 0.7, z: -0.7 }, { x: 0, y: 0.7, z: 0.7 }), radius: 0.05, turns: 2, seconds: 1.2 }],
      pace: { approach: 0.9, turn: 0.7, lower: 0.8, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("scrubbed1", "scrubbed1Left"),
      {
        type: "apart", a: siteAt("sponge", "face"), b: top, during: actingDuring("scrubbed1", "scrubbed1Left"), minimum: 0.05 - CLOSE, maximum: 0.05 + CLOSE,
      },
      { type: "apart", a: siteAt("sponge", "face"), b: top, during: actingAt("end"), minimum: 0.1 },
      owns("plate", actingDuring("start", "end")), owns("sponge", actingDuring("start", "end")),
    ],
  });
}

/** The height of the mattress. */
const BED = 0.6;

/** Bent over the bed from the hips, which go back over the feet. */
const BENT = { lean: { degrees: 60, azimuth: 0, back: 0.15 } } as const;

function single(): IAutoMovieMotionPerformance.IProp {
  return fixture(
    "bed", AutoMovieArchetypeBed.create({ location: LOCATION, id: "bed", kind: "single", height: BED, thickness: 0.2, mass: 45 }, 1), at(0, 0, 0.82, 90),
  );
}

function bed(): IMotionFeatureCase {
  const sweep = (side: 1 | -1) => ({ from: world(side * 0.14, BED + 0.02, 0.56), to: world(side * 0.34, BED + 0.02, 0.56) });
  /** A pillow whose corners are to the performer. */
  const lying = (z: number) => at(0, 0.02, z, 180);
  /** It hangs from those corners, its broad face to the performer. */
  const hanging = (y: number) => at(0, y, 0.5, 180, { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 });
  const pillow = siteAt("pillow", "leftCornerGrip");
  return workCase({
    name: "housework-bed",
    props: [
      single(),
      loose("cover", AutoMovieArchetypeBlanket.create({
        location: LOCATION, id: "cover", kind: "throw", width: 0.7, length: 0.7, thickness: 0.02, arealMass: 0.4,
      }), at(0, BED, 0.9)),
      loose("pillow", AutoMovieArchetypePillow.create({ location: LOCATION, id: "pillow", kind: "bed", ...AutoMovieArchetypePillow.REFERENCE.bed }), at(0, BED + 0.02, 0.8, 180)),
    ],
    play: Household.makeBed({
      stages: [
        {
          kind: "smoothSheet", name: "cover", cover: "cover", grips: { left: "topEdgeLeft", right: "topEdgeRight" }, on: world(0, BED, 0),
          lying: at(0, 0, 0.9), drawn: at(0, 0, 0.78), sweeps: { left: sweep(1), right: sweep(-1) }, count: 2, body: BENT,
          pace: { reach: 0.9, draw: 0.7, lay: 0.5, sweep: 1.4, withdraw: 0.5 },
        },
        {
          kind: "fluffPillow", name: "pillow", pillow: "pillow", grips: { left: "rightCornerGrip", right: "leftCornerGrip" }, on: world(0, BED, 0),
          poses: { lying: lying(0.8), up: hanging(0.42), down: hanging(0.26), laid: lying(0.6) }, shakes: 2, body: BENT,
          pace: { reach: 0.8, raise: 0.7, shake: 0.25, lay: 0.8, withdraw: 0.7 },
        },
      ],
    }),
    promises: [
      actingOrder("coverHeld", "coverDrawn", "coverSmoothing", "coverSmoothed", "pillowHeld", "pillowUp", "pillowDown1", "pillowUp1", "pillowDown2", "pillowUp2", "pillowLaid"),
      gripsOn("left", "cover", "topEdgeLeft", "coverHeld", "coverDrawn"), gripsOn("right", "cover", "topEdgeRight", "coverHeld", "coverDrawn"),
      goesTo("cover", "topEdgeCenter", "coverHeld", "coverDrawn", BACK, 0.11), still("cover", "topEdgeCenter", "coverDrawn", "end"),
      ...([["palmLeft", X], ["palmRight", RIGHT]] as const).flatMap(([palm, out]): readonly IMotionFeaturePromise[] => [
        { type: "travel", point: region(palm), from: actingEvent("coverSmoothing"), to: part("coverSmoothing", "coverSmoothed", 1 / 4), along: out, minimum: 0.18 },
        {
          type: "past", point: region(palm), of: point(0, BED + 0.02, 0), along: UP, during: actingDuring("coverSmoothing", "coverSmoothed"),
          minimum: -0.01, maximum: 0.01,
        },
      ]),
      gripsOn("left", "pillow", "rightCornerGrip", "pillowHeld", "pillowLaid"), gripsOn("right", "pillow", "leftCornerGrip", "pillowHeld", "pillowLaid"),
      ...[1, 2].flatMap((round): readonly IMotionFeaturePromise[] => [
        goesTo("pillow", "leftCornerGrip", round === 1 ? "pillowUp" : "pillowUp1", `pillowDown${round}`, DOWN, 0.15),
        goesTo("pillow", "leftCornerGrip", `pillowDown${round}`, `pillowUp${round}`, UP, 0.15),
      ]),
      { type: "past", point: pillow, of: point(0, BED, 0), along: UP, during: actingAt("pillowLaid"), minimum: 0.07, maximum: 0.11 },
      goesTo("pillow", "leftCornerGrip", "pillowHeld", "pillowLaid", BACK, 0.19),
    ],
  });
}

/** The hands alone: no bed is staged, since a hand under a mattress needs one that yields. */
function corner(): IMotionFeatureCase {
  const below = (x: number, y: number, z: number): IAutoMovieMotionFrameTarget => facing(x, y, z, DOWN, { x: 0, y: 0, z: 1 });
  return workCase({
    name: "housework-tuck-corner",
    play: Household.makeBed({
      stages: [{
        kind: "tuckCorner", name: "corner", hand: "right", corner: { taken: below(0.2, 0.62, 0.44), lifted: below(0.2, 0.72, 0.44) },
        push: { from: below(-0.12, 0.66, 0.36), to: below(-0.12, 0.66, 0.52) }, count: 2, body: BENT,
        pace: { reach: 0.9, lift: 0.5, push: 1.6, withdraw: 0.8 },
      }],
    }),
    promises: [
      actingOrder("cornerTaken", "cornerLifted", "cornerTucked"),
      { type: "travel", point: region("palmLeft"), from: actingEvent("cornerTaken"), to: actingEvent("cornerLifted"), measure: "height", minimum: 0.09, maximum: 0.11 },
      { type: "travel", point: region("palmLeft"), from: actingEvent("cornerLifted"), to: actingEvent("cornerTucked"), maximum: 0.01 },
      { type: "travel", point: region("palmRight"), from: actingEvent("cornerLifted"), to: part("cornerLifted", "cornerTucked", 1 / 4), along: { x: 0, y: 0, z: 1 }, minimum: 0.14 },
      { type: "travel", point: region("palmRight"), from: part("cornerLifted", "cornerTucked", 1 / 4), to: part("cornerLifted", "cornerTucked", 1 / 2), along: BACK, minimum: 0.14 },
    ],
  });
}

function hang(): IMotionFeatureCase {
  const { clothesHanger, garmentRack } = AutoMovieArchetypeGarmentStorage.REFERENCE;
  /** The top of the rail, along the breadth of the performer. */
  const rail = garmentRack.height - 0.5 * garmentRack.postDiameter + 0.5 * garmentRack.railDiameter;
  /** The wearer's back of the jacket beside the bar of the hanger and below it. */
  const threaded = (x: number, y: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: siteOf("hanger", "trouserBar"), x: { metres: x }, y: { metres: -y },
  });
  const wear = siteAt("jacket", "wear");
  const bar = siteAt("hanger", "trouserBar");
  return workCase({
    name: "housework-hang",
    props: [
      fixture("rack", AutoMovieArchetypeGarmentStorage.create({ location: LOCATION, id: "rack", kind: "garmentRack", ...garmentRack }), at(0, 0, 0.5)),
      inHand("hanger", AutoMovieArchetypeGarmentStorage.create({ location: LOCATION, id: "hanger", kind: "clothesHanger", ...clothesHanger }), "right", "trouserBar"),
      inHand("jacket", AutoMovieArchetypeStageJacket.create({
        location: LOCATION, id: "jacket", mass: 0.46, width: 0.42, depth: 0.32, sleeveWidth: 0.2, sleeveLength: 0.04, length: 0.55, zipTravel: 0.15,
      }), "left", "hold"),
    ],
    play: Household.hangAndIronLaundry({
      // The fronts of the hanger and of the jacket to the performer, the hook up.
      mode: "hang", hanger: "hanger", hand: "right", held: facing(-0.05, 1.4, 0.42, DOWN, { x: 0, y: 0, z: 1 }), garment: "jacket",
      threads: [{ site: "wear", at: threaded(0.06, 0.08) }, { site: "wear", at: threaded(-0.03, 0.03) }], carries: "trouserBar",
      // A hook goes over the rail with the hanger square to it.
      rail: { type: "rest", on: facing(-0.05, rail, 0.5, DOWN, X) }, body: { gaze: { target: siteOf("hanger", "hook"), recruit: "head" } },
      pace: { thread: 0.8, seat: 0.4, clear: 0.6, lift: 1, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("threaded1", "threaded2", "garmentPlaced", "hung"), owns("hanger", actingDuring("start", "lifting")),
      { type: "apart", a: wear, b: bar, during: actingAt("threaded1"), minimum: 0.1 - CLOSE, maximum: 0.1 + CLOSE },
      { type: "apart", a: wear, b: bar, during: actingAt("threaded2"), minimum: 0.04, maximum: 0.045 },
      { type: "apart", a: wear, b: bar, during: actingDuring("garmentPlaced", "end"), maximum: CLOSE },
      { type: "apart", a: siteAt("hanger", "hook"), b: point(-0.05, rail, 0.5), during: actingDuring("hung", "end"), maximum: CLOSE },
      goesTo("hanger", "hook", "lifting", "hung", UP, 0.17),
      touches("left", "jacket", false, actingDuring("lifting", "end")), touches("right", "hanger", false, actingAt("end")),
    ],
  });
}

function iron(): IMotionFeatureCase {
  const { clothesIron, ironingBoard } = AutoMovieArchetypeIroningSet.REFERENCE;
  const heel = { x: -0.41, y: 0.8775, z: 0.48 } as const;
  const board = ironingBoard.height;
  const sole = siteAt("iron", "soleplate");
  return workCase({
    name: "housework-iron",
    props: [
      // The rest for the iron to the right hand, the nose of the board to the left.
      fixture("board", AutoMovieArchetypeIroningSet.create({ location: LOCATION, id: "board", kind: "ironingBoard", ...ironingBoard }), at(0.3, 0, heel.z, 90)),
      // It stands on its heel, the handle to the performer.
      loose("iron", AutoMovieArchetypeIroningSet.create({ location: LOCATION, id: "iron", kind: "clothesIron", ...clothesIron }), at(
        heel.x, heel.y + 0.5 * clothesIron.soleLength,
        heel.z + 0.5 * (clothesIron.soleThickness + clothesIron.bodyHeight + clothesIron.handleHeight), -90, X,
      )),
    ],
    play: Household.hangAndIronLaundry({
      mode: "iron", iron: "iron", hand: "right", on: world(0.02, board, heel.z, 90),
      points: [{ x: 0.03, y: 0, z: -0.12 }, { x: 0.03, y: 0, z: 0.14 }, { x: -0.03, y: 0, z: 0.14 }, { x: -0.03, y: 0, z: -0.12 }], passes: 2,
      flat: world(0.42, board, 0.4), steam: { seconds: 0.6, after: 0.8 }, rest: { type: "rest", on: facing(heel.x, heel.y, heel.z, DOWN, BACK) },
      pace: { reach: 0.9, lay: 0.8, iron: 2, stand: 0.9, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("ironTaken", "ironing", "steaming", "steamed", "ironingLeft", "ironPlaced"), gripsOn("right", "iron", "handle", "ironTaken", "ironPlaced"),
      { type: "past", point: sole, of: point(0, board, 0), along: UP, during: actingDuring("ironing", "ironingLeft"), minimum: -CLOSE, maximum: CLOSE },
      { type: "travel", point: sole, from: actingEvent("ironing"), to: part("ironing", "ironingLeft", 0.2), along: X, minimum: 0.18 },
      // The sole stays at its height, so that only the button goes down and comes back.
      goesTo("iron", "steamButtonPad", "ironing", "steaming", DOWN, clothesIron.buttonTravel - 0.0005),
      goesTo("iron", "steamButtonPad", "steamed", "ironingLeft", UP, clothesIron.buttonTravel - 0.0005),
      { type: "past", point: region("palmLeft"), of: point(0, board, 0), along: UP, during: actingDuring("ironTaken", "ironingLeft"), minimum: -0.01, maximum: 0.01 },
      { type: "past", point: region("palmLeft"), of: sole, along: X, during: actingDuring("ironing", "ironingLeft"), minimum: 0.15 },
      { type: "apart", a: siteAt("iron", "heelRest"), b: point(heel.x, heel.y, heel.z), during: actingDuring("ironPlaced", "end"), maximum: CLOSE },
      { type: "past", point: sole, of: siteAt("iron", "heelRest"), along: UP, during: actingDuring("ironPlaced", "end"), minimum: 0.1 },
      touches("right", "iron", false, actingAt("end")),
    ],
  });
}

function water(): IMotionFeatureCase {
  const soil = TOP + 0.2;
  const rose = siteAt("can", "roseHead");
  const [gap, sweep] = [0.15, 0.04] as const;
  const lay = at(-0.32, TOP, 0.55);
  const plants = [{ name: "fern", x: -0.12 }, { name: "herb", x: 0.18 }] as const;
  return workCase({
    name: "housework-water-plants",
    props: [
      BENCH, loose("can", AutoMovieArchetypeWateringCan.create({ location: LOCATION, id: "can", ...AutoMovieArchetypeWateringCan.REFERENCE }), lay),
    ],
    play: Household.waterPlant({
      can: "can", hand: "right", grip: "topHandle", tilt: 30, rest: { type: "rest", on: { type: "world", transform: lay } },
      plants: plants.map(({ name, x }) => ({
        name, at: world(x, soil, 0.86), gap, sweep, count: 2, seconds: { way: 1, pour: 2 },
        body: { gaze: { target: world(x, soil, 0.86), recruit: "head" } },
      })),
      pace: { reach: 0.8, tip: 0.6, lower: 0.9, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("canTaken", "fernOver", "fernWatered", "fernWateredLeft", "fernLevel", "herbOver", "herbWatered", "herbWateredLeft", "herbLevel", "canPlaced"),
      gripsOn("right", "can", "topHandle", "canTaken", "canPlaced"),
      ...plants.flatMap(({ name, x }): readonly IMotionFeaturePromise[] => [
        { type: "past", point: rose, of: point(x, soil, 0.86), along: UP, during: actingDuring(`${name}Over`, `${name}Level`), minimum: gap - CLOSE, maximum: gap + CLOSE },
        { type: "apart", a: rose, b: point(x, soil, 0.86), on: "floor", during: actingDuring(`${name}Over`, `${name}Level`), maximum: sweep + CLOSE },
        { type: "travel", point: rose, from: actingEvent(`${name}Watered`), to: part(`${name}Watered`, `${name}WateredLeft`, 1 / 4), along: RIGHT, minimum: 2 * sweep - CLOSE },
        goesTo("can", "rearHandle", `${name}Over`, `${name}Watered`, UP, 0.2),
        goesTo("can", "rearHandle", `${name}WateredLeft`, `${name}Level`, DOWN, 0.2),
      ]),
      still("can", "rearHandle", "canPlaced", "end"), touches("right", "can", false, actingAt("end")),
    ],
  });
}

/** The can is in the hand from the start and stays there; the other palm bears on its rear handle. */
function waterHeld(): IMotionFeatureCase {
  const soil = { x: -0.05, y: TOP + 0.2, z: 0.86 } as const;
  const rose = siteAt("can", "roseHead");
  return workCase({
    name: "housework-water-both-hands",
    props: [
      BENCH, inHand("can", AutoMovieArchetypeWateringCan.create({ location: LOCATION, id: "can", ...AutoMovieArchetypeWateringCan.REFERENCE }), "right", "topHandle"),
    ],
    play: Household.waterPlant({
      can: "can", hand: "right", support: siteOf("can", "rearHandle"), tilt: 25,
      plants: [{ name: "fern", at: world(soil.x, soil.y, soil.z), gap: 0.15, sweep: 0.03, count: 1, seconds: { way: 1.2, pour: 1.4 } }],
      pace: { reach: 0.8, tip: 0.6, lower: 0.9, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("fernOver", "fernWatered", "fernWateredLeft", "fernLevel"),
      { type: "past", point: rose, of: point(soil.x, soil.y, soil.z), along: UP, during: actingDuring("fernOver", "fernLevel"), minimum: 0.15 - CLOSE, maximum: 0.15 + CLOSE },
      { type: "apart", a: region("palmLeft"), b: siteAt("can", "rearHandle"), during: actingDuring("fernOver", "fernLevel"), maximum: 0.03 },
      goesTo("can", "rearHandle", "fernOver", "fernWatered", UP, 0.15), owns("can", actingDuring("start", "end")),
      touches("left", "can", false, actingAt("end")),
    ],
  });
}

const { REFERENCE: COVERING, create: createCovering } = AutoMovieArchetypeWindowCovering;

/** A curtain on its wand: one hand works and both edges go. */
function wand(): IMotionFeatureCase {
  return workCase({
    name: "housework-curtain-wand",
    props: [fixture("curtain", createCovering({ location: LOCATION, id: "curtain", kind: "curtain", ...COVERING.curtain }), at(0, 0, 0.5, 180))],
    play: Household.operateCurtainsAndWindow({
      kind: "curtainWand", prop: "curtain", hand: "right", travels: [{ travel: 0.3, seconds: 1 }], pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("coveringHeld", "moved1", "coveringLeft"), gripsOn("right", "curtain", "wand", "coveringHeld", "coveringLeft"),
      goesTo("curtain", "wand", "coveringHeld", "moved1", RIGHT, 0.3 - CLOSE), goesTo("curtain", "rightDrawEdge", "coveringHeld", "moved1", X, 0.3 - CLOSE),
      still("curtain", "wand", "moved1", "end"), touches("left", "curtain", false, actingDuring("start", "end")), touches("right", "curtain", false, actingAt("end")),
    ],
  });
}

/** Both edges of a curtain, of the archetype's name or stated by joint and handles. */
function curtains(name: string, kind: Household.ICurtainWork["kind"]): IMotionFeatureCase {
  return workCase({
    name,
    props: [fixture("curtain", createCovering({ location: LOCATION, id: "curtain", kind: "curtain", ...COVERING.curtain }), at(0, 0, 0.5, 180))],
    play: Household.operateCurtainsAndWindow({
      kind, prop: "curtain", hand: "right", both: true, travels: [{ travel: 0.42, seconds: 1.2 }], pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("coveringHeld", "moved1", "coveringLeft"),
      // The left edge of a curtain that faces the performer is to the right hand.
      gripsOn("right", "curtain", "leftDrawEdge", "coveringHeld", "coveringLeft"), gripsOn("left", "curtain", "rightDrawEdge", "coveringHeld", "coveringLeft"),
      goesTo("curtain", "leftDrawEdge", "coveringHeld", "moved1", RIGHT, 0.42 - CLOSE), goesTo("curtain", "rightDrawEdge", "coveringHeld", "moved1", X, 0.42 - CLOSE),
      still("curtain", "leftDrawEdge", "moved1", "end"), touches("right", "curtain", false, actingAt("end")), touches("left", "curtain", false, actingAt("end")),
    ],
  });
}

function blinds(x: number): IAutoMovieMotionPerformance.IProp {
  return fixture("blinds", createCovering({ location: LOCATION, id: "blinds", kind: "blinds", ...COVERING.blinds }), at(x, 0, 0.5, 180));
}

function tilt(): IMotionFeatureCase {
  return workCase({
    name: "housework-blinds-tilt", props: [blinds(0.3)],
    play: Household.operateCurtainsAndWindow({
      kind: "blindsTilt", prop: "blinds", hand: "right", travels: [{ travel: 40, seconds: 0.6, hold: 0.4 }, { travel: 10, seconds: 0.5 }],
      pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("coveringHeld", "moved1", "moved2", "coveringLeft"), gripsOn("right", "blinds", "tiltWand", "coveringHeld", "coveringLeft"),
      { type: "bend", bone: "rightHand", axis: "twist", since: actingEvent("coveringHeld"), during: actingAt("coveringLeft"), minimum: -15, maximum: 15 },
      touches("right", "blinds", false, actingAt("end")),
    ],
  });
}

function lift(): IMotionFeatureCase {
  return workCase({
    name: "housework-blinds-lift", props: [blinds(-0.3)],
    play: Household.operateCurtainsAndWindow({
      kind: "blindsLift", prop: "blinds", hand: "left", travels: [{ travel: 0.4, seconds: 1 }], pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("coveringHeld", "moved1", "coveringLeft"), gripsOn("left", "blinds", "liftCord", "coveringHeld", "coveringLeft"),
      goesTo("blinds", "liftCord", "coveringHeld", "moved1", DOWN, 0.4 - CLOSE), goesTo("blinds", "bottomBar", "coveringHeld", "moved1", UP, 0.4 - CLOSE),
      still("blinds", "bottomBar", "moved1", "end"),
    ],
  });
}

function sash(): IMotionFeatureCase {
  const model = AutoMovieArchetypeWindow.create({ location: LOCATION, id: "window", kind: "hung", width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, travel: 0.4 }, 1);
  return workCase({
    name: "housework-window", props: [fixture("window", model, at(0, 0, 0.55, 180))],
    play: Household.operateCurtainsAndWindow({
      kind: "window", prop: "window", hand: "right", travels: [{ travel: 0.35, seconds: 1.3 }],
      // On the lower rail of the sash beside the handle, 2 cm behind it.
      palm: { type: "proportional", of: siteOf("window", "handle"), x: { metres: -0.2 }, y: { metres: -0.02 } },
      pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("coveringHeld", "moved1", "coveringLeft"), gripsOn("right", "window", "handle", "coveringHeld", "coveringLeft"),
      goesTo("window", "handle", "coveringHeld", "moved1", UP, 0.35 - CLOSE), still("window", "handle", "moved1", "end"),
      { type: "travel", point: region("palmLeft"), from: actingEvent("coveringHeld"), to: actingEvent("moved1"), along: UP, minimum: 0.33 },
    ],
  });
}

/** A cloth goes over a mirror from side to side and down, and then round on one spot. */
function mirror(): IMotionFeatureCase {
  const cloth = siteAt("cloth", "face");
  const glass = siteAt("mirror", "face");
  const [side, clear, radius] = [0.14, 0.06, 0.05] as const;
  const flush = (from: string, to: string): IMotionFeaturePromise => ({
    type: "past", point: cloth, of: glass, along: AHEAD, during: actingDuring(from, to), minimum: -CLOSE, maximum: CLOSE,
  });
  return workCase({
    name: "housework-mirror",
    props: [
      fixture("mirror", AutoMovieArchetypeMirror.create({ location: LOCATION, id: "mirror", kind: "wall", size: "24x36", bottom: 0.95, mass: 9 }), at(0, 0, 0.55, 180)),
      inHand("cloth", AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "cloth", kind: "cloth" }, 1), "right", "grip"),
    ],
    play: Surface.wipeVerticalAndGlass({
      on: { type: "proportional", of: siteOf("mirror", "face"), axes: "world", facing: { y: BACK, z: UP } }, hand: "right", tool: { prop: "cloth", site: "face" },
      passes: [
        { pattern: "serpentine", rows: [0.2, 0.1, 0], from: side, to: -side, seconds: 2.4 },
        { pattern: "circularBuff", left: -0.05, up: -0.15, radius, turns: 3, seconds: 1.8, body: { gaze: { target: siteOf("mirror", "face"), recruit: "head" } } },
      ],
      clear, pace: { approach: 0.9, lift: 0.3, way: 0.4, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("pass1", "pass1Left", "pass1Clear", "pass2", "pass2Left", "pass2Clear"), flush("pass1", "pass1Left"), flush("pass2", "pass2Left"),
      // Three rows and two short ways down, 0.28 m and 0.1 m.
      { type: "travel", point: cloth, from: actingEvent("pass1"), to: part("pass1", "pass1Left", 0.27), along: RIGHT, minimum: 0.25 },
      { type: "travel", point: cloth, from: part("pass1", "pass1Left", 0.37), to: part("pass1", "pass1Left", 0.63), along: X, minimum: 0.25 },
      goesTo("cloth", "face", "pass1", "pass1Left", DOWN, 0.2 - CLOSE), goesTo("cloth", "face", "pass1Left", "pass1Clear", BACK, clear - CLOSE),
      // Half a round apart.
      { type: "travel", point: cloth, from: actingEvent("pass2"), to: part("pass2", "pass2Left", 1 / 6), along: RIGHT, minimum: 0.09 },
      goesTo("cloth", "face", "pass2Left", "pass2Clear", BACK, clear - CLOSE),
    ],
  });
}

/** The hand alone, down two columns of a wall mirror with a step to the left between them. */
function columns(): IMotionFeatureCase {
  const [top, bottom, clear, step] = [0.25, -0.25, 0.06, 0.3] as const;
  const palm = region("palmRight");
  const glass = siteAt("mirror", "face");
  /** A sole beside the place it has as the act opens. */
  const beside = (site: "soleLeft" | "soleRight"): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site }, axes: "heading", x: { metres: step },
  });
  return workCase({
    name: "housework-pane-columns",
    // 0.61 m wide, so that both columns lie on it.
    props: [fixture("mirror", AutoMovieArchetypeMirror.create({ location: LOCATION, id: "mirror", kind: "wall", size: "24x36", bottom: 0.9, mass: 9 }), at(0, 0, 0.5, 180))],
    play: Surface.wipeVerticalAndGlass({
      on: { type: "proportional", of: siteOf("mirror", "face"), axes: "world", facing: { y: BACK, z: UP } }, hand: "right",
      passes: [
        { pattern: "squeegeeVertical", column: -0.12, top, bottom, seconds: 1.2 },
        {
          pattern: "squeegeeVertical", column: -0.12 + step, top, bottom, seconds: 1.2,
          step: { first: "left", to: { left: beside("soleLeft"), right: beside("soleRight") }, seconds: 0.5 },
        },
      ],
      clear, lift: 0.04, pace: { approach: 0.9, lift: 0.3, way: 0.6, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("pass1", "pass1Left", "pass1Clear", "pass2Way", "pass2", "pass2Left", "pass2Clear"),
      ...["pass1", "pass2"].flatMap((pass): readonly IMotionFeaturePromise[] => [
        { type: "past", point: palm, of: glass, along: AHEAD, during: actingDuring(pass, `${pass}Left`), minimum: -0.01, maximum: 0.01 },
        { type: "travel", point: palm, from: actingEvent(pass), to: actingEvent(`${pass}Left`), along: DOWN, minimum: 0.48 },
        { type: "past", point: palm, of: glass, along: BACK, during: actingAt(`${pass}Clear`), minimum: clear - 0.01 },
      ]),
      { type: "travel", point: region("soleLeft"), from: actingEvent("pass1Clear"), to: actingEvent("pass2Way"), along: X, minimum: step - 0.01 },
      { type: "travel", point: region("soleRight"), from: actingEvent("pass1"), to: actingEvent("pass2Way"), maximum: 0.01 },
      { type: "travel", point: region("soleRight"), from: actingEvent("pass2Way"), to: actingEvent("pass2"), along: X, minimum: step - 0.01 },
      { type: "travel", point: palm, from: actingEvent("pass1Left"), to: actingEvent("pass2"), along: X, minimum: step - 0.01 },
    ],
  });
}

/** Metres of each stroke along the floor and of each step. */
const [STROKE, STEP] = [0.3, 0.3] as const;

/** The strokes of a cleaning tool that starts here and goes on by half a step at each pass. */
function passes(x: number, z: number): AutoMovieMotionHumanUtensilTasks.IFloorPass[] {
  const sole = (site: "soleLeft" | "soleRight"): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site }, axes: "heading", z: { metres: STEP },
  });
  return [
    { at: world(x, 0, z), step: { side: "left", to: sole("soleLeft") } },
    { at: world(x, 0, z + 0.5 * STEP), step: { side: "right", to: sole("soleRight") } },
  ];
}

/** Each stroke goes out on the floor with its step and comes back over the planted feet. */
function strokes(prop: string, site: string): readonly IMotionFeaturePromise[] {
  return [
    actingOrder("pass1", "pass1Far", "pass2", "pass2Far"),
    ...([["pass1", "pass2", "soleLeft", 0.5 * STEP], ["pass2", "end", "soleRight", 0]] as const).flatMap(([pass, next, sole, on]): readonly IMotionFeaturePromise[] => [
      goesTo(prop, site, pass, `${pass}Far`, AHEAD, STROKE - CLOSE), goesTo(prop, site, `${pass}Far`, next, BACK, STROKE - on - CLOSE),
      { type: "travel", point: region(sole), from: actingEvent(pass), to: actingEvent(`${pass}Far`), along: AHEAD, minimum: STEP - 0.01 },
      { type: "travel", point: region(sole), from: actingEvent(`${pass}Far`), to: actingEvent(next), maximum: 0.01 },
    ]),
    { type: "past", point: siteAt(prop, site), of: point(0, 0, 0), along: UP, during: actingDuring("pass1", "end"), minimum: -CLOSE, maximum: CLOSE },
  ];
}

/** A mop or a broom that stands ahead is taken by its shaft and goes over the floor under a leaning trunk. */
function wiped(mode: "mop" | "sweep"): IMotionFeatureCase {
  const size = { location: LOCATION, id: "tool", width: 0.3, shaftDiameter: 0.025, mass: 0.7 } as const;
  return workCase({
    name: `housework-${mode}-way`,
    props: [loose("tool", mode === "mop"
      ? AutoMovieArchetypeMop.create({ ...size, length: 1.39, upperGripHeight: 1.02, lowerGripHeight: 0.75 })
      : AutoMovieArchetypeBroom.create({ ...size, length: 1.56, upperGripHeight: 1.16, lowerGripHeight: 0.86 }), at(0, 0, 0.55, -35, X))],
    play: AutoMovieMotionHumanUtensilTasks.cleanFloorAlongPath({
      mode, tool: "tool", grips: { left: "upperGrip", right: "lowerGrip" }, taken: true, near: at(0, 0, 0, -35, X), far: at(0, 0, STROKE, -25, X),
      passes: passes(0, 0.55), lift: 0.03, body: { lean: { degrees: 10, azimuth: 0 }, gaze: { target: siteOf("tool", "face"), recruit: "head" } },
      pace: { approach: 0.8, out: 0.8, back: 0.6 },
    }),
    promises: [
      ...strokes("tool", "face"), gripsOn("left", "tool", "upperGrip", "pass1", "end"), gripsOn("right", "tool", "lowerGrip", "pass1", "end"),
      // Ten degrees over the length of the trunk; upright, the head is over the hips.
      {
        type: "past", point: { type: "joint", bone: "head" }, of: { type: "joint", bone: "hips" }, along: AHEAD,
        during: actingAt("pass1", "pass2"), minimum: 0.08,
      },
    ],
  });
}

function vacuuming(): IMotionFeatureCase {
  return workCase({
    name: "housework-vacuum-way",
    props: [inHand("vacuum", AutoMovieArchetypeVacuumCleaner.create({
      location: LOCATION, id: "vacuum", ...AutoMovieArchetypeVacuumCleaner.REFERENCE,
    }, 1), "right", "handle", { neckHinge: 40 })],
    play: AutoMovieMotionHumanUtensilTasks.cleanFloorAlongPath({
      mode: "vacuum", tool: "vacuum", hand: "right", grip: "handle", near: at(0, 0, 0), far: at(0, 0, STROKE), passes: passes(-0.2, 0.75), lift: 0.03,
      body: { lean: { degrees: 5, azimuth: 45 }, gaze: { target: siteOf("vacuum", "floorHead"), recruit: "head" } }, pace: { approach: 0.8, out: 0.9, back: 0.7 },
    }),
    promises: [...strokes("vacuum", "floorHead"), gripsOn("right", "vacuum", "handle", "start", "end"), touches("left", "vacuum", false, actingDuring("start", "end"))],
  });
}

const LOCATION = here();
