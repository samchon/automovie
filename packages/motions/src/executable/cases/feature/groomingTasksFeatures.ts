import {
  AutoMovieArchetypeCleaning,
  AutoMovieArchetypeCloth,
  AutoMovieArchetypeComb,
  AutoMovieArchetypeCompactMirror,
  AutoMovieArchetypeMakeupItem,
  AutoMovieArchetypeMirror,
  AutoMovieArchetypeShavingRazor,
  AutoMovieArchetypeShower,
  AutoMovieArchetypeTable,
  AutoMovieArchetypeToothbrush,
  AutoMovieArchetypeWashbasin,
} from "@automovie/archetypes";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanGroomingTasks as Tasks } from "../../../templates/everyday/tasks/AutoMovieMotionHumanGroomingTasks";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, siteAt, TOP, touches, UP, X } from "./workCase";

const { ONE, at, bystander, fixture, inHand, siteOf, withPartner, world } = socialActCase;

const LOCATION = here();
const TIMING = { approach: 0.7, withdraw: 0.6 } as const;
const GLASS = siteOf("mirror", "face");
/** A forearm ahead of the eyes, a held glass's `+Y` toward them. */
const VIEW = world(0.05, 1.5, 0.36, -90, { x: 1, y: 0, z: 0 });

/** Washing, shaving, hair and make-up, each at its stated tool and place. */
export function groomingTasksFeatures(): readonly IMotionFeatureCase[] {
  return [
    one("grooming-brush-teeth", () => Tasks.brushTeeth({
      ...TIMING, toothbrush: "brush", tip: "face", hand: "right",
      quadrants: [
        Tasks.BRUSHING.quadrants.left, Tasks.BRUSHING.quadrants.front, Tasks.BRUSHING.quadrants.right,
      ],
      strokes: Tasks.BRUSHING.strokes, travelSeconds: 0.25, jawOpen: Tasks.BRUSHING.jawOpen,
      rinseAndSpit: { washbasin: "basin", leanSeconds: 0.8, riseSeconds: 0.8, aboveMetres: 0.15 },
    }), ["quadrant0", "quadrant2", "brushed", "spat"], () => [
      inHand("brush", AutoMovieArchetypeToothbrush.create({
        location: LOCATION, length: 0.185, width: 0.011, mass: 0.021, headLength: 0.028, headHeight: 0.017,
      }), "right", "grip"),
      basin(),
    ], [
      ...(["quadrant0", "quadrant1", "quadrant2"] as const).map((quadrant): IMotionFeaturePromise => ({
        type: "meet", a: BRISTLES, b: { type: "region", region: "mouth" }, during: actingAt(quadrant), within: 0.035,
      })),
      // Across the front teeth to the performer's right and back.
      {
        type: "swings", point: BRISTLES, along: { x: -1, y: 0, z: 0 }, count: Tasks.BRUSHING.strokes.count, least: 0.008,
        during: actingDuring("quadrant1", "quadrant2"),
      },
      { type: "past", point: { type: "region", region: "mouth" }, of: siteAt("basin", "bowl"), along: UP, during: actingAt("spat"), minimum: 0.12, maximum: 0.18 },
    ]),
    one("grooming-wash-hands", () => Tasks.washFaceAndHands({
      ...TIMING, ...WASHING, mode: "hands", leanDegrees: Tasks.WASH_LEANS.hands,
      lever: { at: siteOf("basin", "tap"), openSeconds: 0.4, closeSeconds: 0.4 },
    }), ["opened", "lather", "closed"], () => [basin()], [
      // One palm lies on the other as the lather begins and each time it comes back.
      { type: "meet", a: palm("Right"), b: palm("Left"), during: actingAt("lather") },
      { type: "swings", point: palm("Right"), along: AHEAD, count: WASHING.strokes.count, least: 0.03, during: actingDuring("lather", "rinsed") },
      { type: "meet", a: palm("Left"), b: { type: "site", prop: "basin", site: "spout" }, during: actingAt("rinsed"), within: 0.12 },
    ]),
    one("grooming-wash-face", () => Tasks.washFaceAndHands({
      ...TIMING, ...WASHING, mode: "face", splashSeconds: 0.5, leanDegrees: Tasks.WASH_LEANS.face,
    }), ["wet", "lather", "rinsed"], () => [basin()], [
      ...(["Left", "Right"] as const).map((side): IMotionFeaturePromise =>
        ({ type: "meet", a: palm(side), b: { type: "region", region: `cheek${side}` }, during: actingAt("lather", "splashed") })),
    ]),
    one("grooming-towel-hair", () => Tasks.towelDry({
      ...TIMING, towel: "towel",
      grasp: {
        left: { particle: 0, at: world(TOWEL.width / 2, TOWEL.height, TOWEL.near) },
        right: { particle: 2, at: world(-TOWEL.width / 2, TOWEL.height, TOWEL.near) },
      },
      ends: [
        { left: world(0.22, 1.72, 0.04), right: world(-0.14, 1.66, 0.04) },
        { left: world(0.14, 1.66, 0.04), right: world(-0.22, 1.72, 0.04) },
      ],
      draws: 5, drawSeconds: 0.5, raiseSeconds: 0.9, lowerSeconds: 0.9,
    }), ["drying", "relax"], () => [towel(), towelTable()], [
      // One hand to either side of the top of the head, to and fro across it, the towel in both.
      ...(["Left", "Right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
        { type: "apart", a: palm(side), b: { type: "region", region: "crown" }, during: actingDuring("drying", "dried"), maximum: 0.32 },
        { type: "swings", point: palm(side), along: { x: -1, y: 0, z: 0 }, count: 2, least: 0.06, during: actingDuring("drying", "draw4") },
        touches(side === "Left" ? "left" : "right", "towel", true, actingDuring("gripped", "relax")),
      ]),
      { type: "past", point: palm("Left"), of: palm("Right"), along: X, during: actingDuring("drying", "dried"), minimum: 0.25 },
    ]),
    one("grooming-comb", () => Tasks.combOrBrushHair({
      ...TIMING, prop: "comb", site: "face", hand: "right", path: "topBack",
      strokes: { count: 4, seconds: 3.2 }, steadyWithOtherHand: true, mirror: GLASS,
    }), ["combing", "relax"], () => [
      inHand("comb", AutoMovieArchetypeComb.create({
        location: LOCATION, length: 0.133, width: 0.026, thickness: 0.0035, mass: 0.015,
      }), "right", "grip"),
      mirror(),
    ], [
      ...(["forehead", "crown", "headBack"] as const).map((over, i): IMotionFeaturePromise => ({
        type: "meet", a: siteAt("comb", "face"), b: { type: "region", region: over },
        during: actingAt(i === 0 ? "combing" : `combingLeg${i}`),
      })),
      { type: "swings", point: siteAt("comb", "face"), along: { x: 0, y: 0, z: -1 }, count: 4, least: 0.1, during: actingDuring("combing", "relax") },
      { type: "meet", a: palm("Left"), b: { type: "region", region: "templeLeft" }, during: actingDuring("combing", "relax") },
    ]),
    one("grooming-shave", () => Tasks.shaveFace({
      ...TIMING, razor: "razor", blade: "face", hand: "right",
      zones: ["cheekRight", "chin", "upperLip"], mirror: GLASS,
      strokes: { count: 3, seconds: 1.8 }, strokeMetres: 0.04, travelSeconds: 0.5,
      rinse: { washbasin: "basin", seconds: 0.8 },
    }), ["zone0", "rinse0", "zone1", "zone2"], () => [
      inHand("razor", AutoMovieArchetypeShavingRazor.create({
        location: LOCATION, model: "gilletteMach3",
        width: 0.014, headWidth: 0.04, headHeight: 0.0224, headLength: 0.015,
      }), "right", "grip"),
      basin(), mirror(),
    ], [
      ...(["cheekRight", "chin", "mouth"] as const).map((zone, i): IMotionFeaturePromise => ({
        type: "meet", a: siteAt("razor", "face"), b: { type: "region", region: zone }, during: actingAt(`zone${i}`),
      })),
      {
        type: "swings", point: siteAt("razor", "face"), along: { x: 0, y: -1, z: 0 }, count: 3, least: 0.03,
        during: actingDuring("zone0", "zone0Left"),
      },
      { type: "meet", a: siteAt("razor", "face"), b: siteAt("basin", "bowl"), during: actingAt("rinse0") },
    ]),
    one("grooming-makeup", () => Tasks.applyMakeup({
      ...TIMING, kind: "brushPowder", applicator: "brush", tip: "tip", hand: "right",
      compact: "compact", mirror: "mirrorFace", view: VIEW, targetSide: "right",
      strokes: { count: 5, seconds: 2.5 }, strokeMetres: 0.03,
    }), ["applying", "relax"], () => [
      inHand("brush", AutoMovieArchetypeMakeupItem.create({
        location: LOCATION, kind: "makeupBrush", ...AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush,
      }), "right", "grip"),
      makeupCompact(),
    ], [
      { type: "meet", a: { type: "site", prop: "brush", site: "tip" }, b: { type: "region", region: "cheekRight" }, during: actingAt("applying") },
      stroked("brush", "tip", 5, 0.02),
    ]),
    one("grooming-mascara", () => Tasks.applyMakeup({
      ...TIMING, kind: "mascara", applicator: "wand", tip: "wandTip", hand: "right",
      compact: "compact", mirror: "mirrorFace", view: VIEW, targetSide: "right",
      strokes: { count: 4, seconds: 2.4 }, strokeMetres: 0.015,
    }), ["applying", "relax"], () => [
      inHand("wand", AutoMovieArchetypeMakeupItem.create({
        location: LOCATION, kind: "mascaraWand", ...AutoMovieArchetypeMakeupItem.REFERENCE.mascaraWand,
      }), "right", "capGrip"),
      makeupCompact(),
    ], [
      // At the lashes of the right eye, 12 mm before its middle, and up from there.
      {
        type: "apart", a: { type: "site", prop: "wand", site: "wandTip" }, b: { type: "joint", bone: "rightEye" },
        during: actingDuring("applying", "relax"), maximum: 0.025,
      },
      stroked("wand", "wandTip", 4, 0.01),
    ]),
    one("grooming-compact-mirror", () => Tasks.checkCompactMirror({
      ...TIMING, compact: "compact", mirror: "face", hand: "left", view: VIEW, holdSeconds: 1.5,
    }), ["applying", "relax"], () => [
      inHand("compact", AutoMovieArchetypeCompactMirror.create({
        location: LOCATION, kind: "clamshellCompact",
        ...AutoMovieArchetypeCompactMirror.REFERENCE.clamshellCompact,
      }), "left", "baseGrip", { lidHinge: LID_OPEN }),
    ], [
      { type: "apart", a: siteAt("compact", "face"), b: { type: "region", region: "noseBridge" }, during: actingDuring("applying", "relax"), minimum: 0.15, maximum: 0.45 },
      { type: "faces", point: siteAt("compact", "face"), toward: { x: 0, y: 0, z: -1 }, during: actingDuring("applying", "relax"), maximum: 5 },
      ...(["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise =>
        ({ type: "aim", bone, at: siteAt("compact", "face"), during: actingAt("applying"), maximum: 5 })),
    ]),
    one("grooming-shower-operatecontrol", () => Tasks.showerWash({
      ...TIMING, stage: "operateControl", shower: "shower", control: "control", hand: "right", seconds: 4,
    }), ["working", "relax"], () => [shower()], [
      { type: "meet", a: { type: "socket", socket: "gripRight" }, b: siteAt("shower", "control"), during: actingDuring("working", "relax") },
    ]),
    one("grooming-shower-shampoohair", () => Tasks.showerWash({
      ...TIMING, stage: "shampooHair", strokes: { count: 4, seconds: 4 },
    }), ["working", "relax"], () => [shower()], [
      ...(["Left", "Right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
        { type: "meet", a: palm(side), b: { type: "region", region: `temple${side}` }, during: actingAt("working") },
        // Back along the head to the ear.
        { type: "swings", point: palm(side), along: { x: 0, y: 0, z: -1 }, count: 4, least: 0.03, during: actingDuring("working", "relax") },
      ]),
    ]),
    one("grooming-shower-washbody", () => Tasks.showerWash({
      ...TIMING, stage: "washBody", sponge: { prop: "sponge", site: "face" }, hand: "right",
      regions: Tasks.WASH_REGIONS, secondsPerRegion: 1, travelSeconds: 0.5,
    }), ["wash0", "relax"], () => [
      shower(),
      inHand("sponge", AutoMovieArchetypeCleaning.create({
        location: LOCATION, kind: "sponge", mass: 0.02,
      }, 1), "right", "grip"),
    ], Tasks.WASH_REGIONS.map((washed, i) => (
      { type: "meet", a: siteAt("sponge", "face"), b: { type: "region", region: washed }, during: actingAt(`wash${i}`) }
    ))),
    one("grooming-shower-rinseface", () => Tasks.showerWash({
      ...TIMING, stage: "rinseFace", seconds: 4, tipDegrees: 15,
    }), ["working", "relax"], () => [shower()], [
      ...(["Left", "Right"] as const).map((side): IMotionFeaturePromise => ({
        type: "apart", a: palm(side), b: { type: "region", region: `cheek${side}` }, during: actingDuring("working", "relax"), maximum: 0.06,
      })),
      { type: "bend", bone: "head", axis: "flexion", maximum: -10, during: actingAt("relax") },
    ]),
    ...elsewhere(),
  ];
}

/** The same acts on somebody else, on one's own legs and on a thing: each place is the author's own. */
function elsewhere(): readonly IMotionFeatureCase[] {
  const partner = (site: AutoMovieHumanoidRegion): IMotionFeaturePoint => ({ type: "region", region: site, subject: "b" });
  const theirs = (site: AutoMovieHumanoidRegion) => siteOf("b", site);
  /** The tool or palm that works on the partner, who stands before the performer. */
  const groomed = (
    name: string, yaw: number, play: () => IAutoMovieMotionHumanPlay, order: readonly string[],
    props: IAutoMovieMotionPerformance.IProp[], seen: readonly IMotionFeaturePromise[],
  ): IMotionFeatureCase => socialActCase({
    name, performers: withPartner(0, 0.5, yaw), order, props, tracks: [["a", "act", play], bystander()], seen,
  });
  const hood = facing(-0.15, TOP, 0.45, UP, AHEAD);
  return [
    groomed("grooming-makeup-partner", 180, () => Tasks.applyMakeup({
      ...TIMING, kind: "brushPowder", applicator: "brush", tip: "tip", hand: "right", at: theirs("cheekLeft"),
      compact: "compact", mirror: "mirrorFace", view: world(0.3, 1.2, 0.3, -90, { x: 1, y: 0, z: 0 }), targetSide: "left",
      strokes: { count: 3, seconds: 1.5 }, strokeMetres: 0.03,
    }), ["applying", "relax"], [
      inHand("brush", AutoMovieArchetypeMakeupItem.create({
        location: LOCATION, kind: "makeupBrush", ...AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush,
      }), "right", "grip"),
      makeupCompact(),
    ], [{ type: "meet", a: siteAt("brush", "tip"), b: partner("cheekLeft"), during: actingAt("applying") }, stroked("brush", "tip", 3, 0.02)]),
    // The partner looks the same way as the performer, who stands behind.
    groomed("grooming-comb-partner", 0, () => Tasks.combOrBrushHair({
      ...TIMING, prop: "comb", site: "face", hand: "right", path: [theirs("crown"), theirs("headBack"), theirs("nape")],
      strokes: { count: 3, seconds: 3 }, steadyWithOtherHand: true, steadyAt: theirs("shoulderLeft"),
    }), ["combing", "relax"], [
      inHand("comb", AutoMovieArchetypeComb.create({
        location: LOCATION, length: 0.133, width: 0.026, thickness: 0.0035, mass: 0.015,
      }), "right", "grip"),
    ], [
      ...(["crown", "headBack", "nape"] as const).map((over, i): IMotionFeaturePromise => ({
        type: "meet", a: siteAt("comb", "face"), b: partner(over), during: actingAt(i === 0 ? "combing" : `combingLeg${i}`),
      })),
      { type: "swings", point: siteAt("comb", "face"), along: { x: 0, y: -1, z: 0 }, count: 3, least: 0.1, during: actingDuring("combing", "relax") },
      { type: "meet", a: palm("Left"), b: partner("shoulderLeft"), during: actingDuring("combing", "relax") },
    ]),
    groomed("grooming-shave-partner", 180, () => Tasks.shaveFace({
      ...TIMING, razor: "razor", blade: "face", hand: "right", zones: [theirs("cheekLeft")], mirror: theirs("cheekLeft"),
      strokes: { count: 2, seconds: 1.6 }, strokeMetres: 0.04, travelSeconds: 0.5,
    }), ["zone0", "relax"], [
      inHand("razor", AutoMovieArchetypeShavingRazor.create({
        location: LOCATION, model: "gilletteMach3", width: 0.014, headWidth: 0.04, headHeight: 0.0224, headLength: 0.015,
      }), "right", "grip"),
    ], [
      { type: "meet", a: siteAt("razor", "face"), b: partner("cheekLeft"), during: actingAt("zone0") },
      { type: "swings", point: siteAt("razor", "face"), along: { x: 0, y: -1, z: 0 }, count: 2, least: 0.03, during: actingDuring("zone0", "relax") },
    ]),
    groomed("grooming-shampoo-partner", 0, () => Tasks.showerWash({
      ...TIMING, stage: "shampooHair", strokes: { count: 3, seconds: 3 },
      ends: [{ left: theirs("templeLeft"), right: theirs("templeRight") }, { left: theirs("earLeft"), right: theirs("earRight") }],
    }), ["working", "relax"], [], (["Left", "Right"] as const).flatMap((side): readonly IMotionFeaturePromise[] => [
      { type: "meet", a: palm(side), b: partner(`temple${side}`), during: actingAt("working") },
      { type: "swings", point: palm(side), along: { x: 0, y: 0, z: -1 }, count: 3, least: 0.03, during: actingDuring("working", "relax") },
    ])),
    one("grooming-wash-hood", () => Tasks.showerWash({
      ...TIMING, stage: "washBody", sponge: { prop: "sponge", site: "face" }, hand: "right",
      regions: [hood], rub: { count: 3, metres: 0.12 }, secondsPerRegion: 2.4, travelSeconds: 0.5,
    }), ["wash0", "relax"], () => [
      BENCH, inHand("sponge", AutoMovieArchetypeCleaning.create({ location: LOCATION, kind: "sponge", mass: 0.02 }, 1), "right", "grip"),
    ], [
      { type: "meet", a: siteAt("sponge", "face"), b: { type: "world", point: { x: -0.15, y: TOP, z: 0.45 } }, during: actingAt("wash0") },
      { type: "swings", point: siteAt("sponge", "face"), along: AHEAD, count: 3, least: 0.1, during: actingDuring("wash0", "relax") },
    ]),
    one("grooming-wash-legs", () => Tasks.washFaceAndHands({
      ...TIMING, ...WASHING, mode: "place", leanDegrees: Tasks.WASH_LEANS.hands,
      places: { left: { type: "site", site: "thighFrontLeft" }, right: { type: "site", site: "thighFrontRight" } },
    }), ["wet", "lather", "rinsed"], () => [basin()], (["Left", "Right"] as const).map((side): IMotionFeaturePromise => (
      { type: "meet", a: palm(side), b: { type: "region", region: `thighFront${side}` }, during: actingAt("lather") }
    ))),
  ];
}

const BRISTLES: IMotionFeaturePoint = siteAt("brush", "face");

function palm(side: "Left" | "Right"): IMotionFeaturePoint {
  return { type: "region", region: `palm${side}` };
}

/** The tip goes up the skin once for each stroke. */
function stroked(prop: string, site: string, count: number, least: number): IMotionFeaturePromise {
  return {
    type: "swings", point: { type: "site", prop, site }, along: UP, count, least, during: actingDuring("applying", "relax"),
  };
}

function makeupCompact(): IAutoMovieMotionPerformance.IProp {
  return inHand("compact", AutoMovieArchetypeMakeupItem.create({
    location: LOCATION, kind: "compactMirror", ...AutoMovieArchetypeMakeupItem.REFERENCE.compactMirror,
  }), "left", "grip", { lid: LID_OPEN });
}

/** Degrees either compact's lid stands open, its hinge's whole travel. */
const LID_OPEN: number = 150;

/** Hands held palm up below the spout, side by side, the water on the fingers. */
const WASHING = {
  washbasin: "basin",
  palms: { left: underSpout(0.05), right: underSpout(-0.05) },
  hand: "right", strokes: { count: 4, seconds: 2 }, strokeMetres: 0.05,
  wetSeconds: 0.8, rinseSeconds: 0.8, travelSeconds: 0.5,
} as const;

/** A hand towel as it lies on the table: its size, height and near edge, metres. */
const TOWEL = { width: 0.5, length: 0.7, thickness: 0.0045, height: 0.752, near: 0.3 } as const;

/** A level place this far to the performer's left, below the spout and before it. */
function underSpout(left: number): IAutoMovieMotionFrameTargetProportional {
  return {
    type: "proportional", of: siteOf("basin", "spout"), axes: "world",
    x: { metres: left }, y: { metres: -0.06 }, z: { metres: -0.06 },
  };
}

function basin():IAutoMovieMotionPerformance.IProp {
  return fixture("basin", AutoMovieArchetypeWashbasin.create({
    location: LOCATION, mass: 16, rim: 0.865, floorThickness: 0.015, tapDiameter: 0.04, spoutDiameter: 0.02,
    leverWidth: 0.015, leverHeight: 0.012, leverDepth: 0.09,
  }, 1), at(0, 0, 0.74, 180));
}

function mirror(): IAutoMovieMotionPerformance.IProp {
  return fixture("mirror", AutoMovieArchetypeMirror.create({
    location: LOCATION, kind: "wall", size: "24x36", bottom: 1.016, mass: 9,
  }, 1), at(0, 0, 0.74, 180));
}

/** The valve wall stands ahead of the bather and the tray is set flush with the floor. */
function shower(): IAutoMovieMotionPerformance.IProp {
  return fixture("shower", AutoMovieArchetypeShower.create({
    location: LOCATION, threshold: 0.013, wallHeight: 2, wall: 0.05, seatThickness: 0.03,
    seatGap: 0.075, mass: 85, valveRadius: 0.03, valveProjection: 0.04,
    sprayHeight: 1.9, sprayReach: 0.15, headRadius: 0.06, headThickness: 0.03,
    armRadius: 0.01, drainRadius: 0.05, drainRise: 0.002,
  }, 1), at(-0.5, -0.013, 0, 90));
}

function towelTable(): IAutoMovieMotionPerformance.IProp {
  return fixture("towelTable", AutoMovieArchetypeTable.create({
    location: LOCATION, kind: "dining", height: 0.75, length: 0.8, mass: 20,
  }, 1), at(0, 0, 0.66));
}

/** The towel lies flat, its near edge to the performer. */
function towel(): IAutoMovieMotionPerformance.IProp {
  const { width, length, thickness, height, near } = TOWEL;
  return AutoMovieMotionHumanObject.textile({
    id: "towel", location: LOCATION, frame: at(0, height, near + length / 2),
    subject: AutoMovieArchetypeCloth.create({
      location: LOCATION, id: "towel", model: "towel", width, length, thickness, arealMass: 0.55,
    }),
  }, {
    columns: 3, rows: 5, friction: 0.4, solver: SOFT_SOLVER,
    colliders: [{ kind: "plane", id: "table", normal: { x: 0, y: 1, z: 0 }, offset: 0.75 }],
  });
}

function one(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  order: readonly string[],
  props: () => IAutoMovieMotionPerformance.IProp[],
  seen: readonly IMotionFeaturePromise[] = [],
): IMotionFeatureCase {
  return socialActCase({ name, performers: ONE, order, props: props(), tracks: [["a", "act", play]], seen });
}
