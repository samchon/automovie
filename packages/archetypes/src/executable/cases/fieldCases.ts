import { AutoMovieGeometryMath } from "@automovie/geometry";
import { WATER_POLO_GOAL_BANDS } from "../../internal/field-and-court/WATER_POLO_GOAL_BANDS";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { FIELD_GOAL_BANDS } from "../../internal/field-and-court/FIELD_GOAL_BANDS";
import { PUTTING_GREEN_HOLE } from "../../internal/field-and-court/PUTTING_GREEN_HOLE";
import { TENNIS_NET_BANDS } from "../../internal/field-and-court/TENNIS_NET_BANDS";
import { VOLLEYBALL_NET_CLASSES } from "../../internal/field-and-court/VOLLEYBALL_NET_CLASSES";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeBasketballHoop } from "../../templates/sport/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeVolleyballNet } from "../../templates/sport/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeTennisNet } from "../../templates/sport/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeFieldGoal } from "../../templates/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeIcePatch } from "../../templates/sport/field/AutoMovieArchetypeIcePatch";
import { AutoMovieArchetypePoolEdge } from "../../templates/sport/field/AutoMovieArchetypePoolEdge";
import { AutoMovieArchetypePuttingGreen } from "../../templates/sport/field/AutoMovieArchetypePuttingGreen";
import { AutoMovieArchetypeStartingBlock } from "../../templates/sport/field/AutoMovieArchetypeStartingBlock";
import { AutoMovieArchetypeThrowingCircle } from "../../templates/sport/field/AutoMovieArchetypeThrowingCircle";
import { AutoMovieArchetypeWaterPoloGoal } from "../../templates/sport/field/AutoMovieArchetypeWaterPoloGoal";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { asPartCase } from "./internal/asPartCase";

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

const DEGREE: number = Math.PI / 180;

/** How far a football goal's rear net leans from upright, radians. */
const LEAN: number = AutoMovieGeometryMath.atan2(2 - 0.9, 2.44);

/** A low block of its author's own sizes, its rear plate steeper. */
const ownBlock = (
  changes: Partial<AutoMovieArchetypeStartingBlock.IPartParams> = {},
) =>
  asPartCase("case", AutoMovieArchetypeStartingBlock.part({
    model: "specimen",
    setback: 0.15,
    spacing: 0.3,
    angle: 30,
    rearAngle: 20,
    rail: 0.06,
    railHeight: 0.045,
    railLength: 0.7,
    plateWidth: 0.1,
    plateHeight: 0.16,
    plateThickness: 0.015,
    coverThickness: 0.004,
    clampLength: 0.05,
    clampHeight: 0.03,
    spikeLength: 0.012,
    spikeDiameter: 0.005,
    spikes: 3,
    massKg: 4,
    ...changes,
  }), { seed: 1 });

/** A practice circle for the shot with a wider sector and a deeper board. */
const shotCircle = (
  changes: Partial<AutoMovieArchetypeThrowingCircle.IPartParams> = {},
) =>
  AutoMovieArchetypeThrowingCircle.part({
    event: "shot",
    massKg: 90,
    lineHeight: 0.01,
    diameter: 2.14,
    sunk: 0.015,
    rim: 0.01,
    line: 0.06,
    lineLength: 0.9,
    tape: 0.003,
    sector: 40,
    sectorNear: 1.5,
    sectorLength: 8,
    stopSpan: 60,
    stopWidth: 0.2,
    stopHeight: 0.11,
    ...changes,
  });

/** A narrower runway with a tighter arc. */
const javelinRunway = (
  changes: Partial<AutoMovieArchetypeThrowingCircle.IPartParams> = {},
) =>
  AutoMovieArchetypeThrowingCircle.part({
    event: "javelin",
    massKg: 600,
    lineHeight: 0.01,
    length: 32,
    width: 3,
    radius: 6,
    arcWidth: 0.08,
    line: 0.04,
    lineLength: 0.8,
    sectorLength: 10,
    ...changes,
  });

/** The goals, nets, pool edges and greens the games are played at. */
export const fieldCases: Readonly<Record<string, IArchetypeCase>> = {
  "ice-hockey-goal-zero-pipe": {
    create: () => asPartCase("case", AutoMovieArchetypeFieldGoal.part({
      ...SPORT_INPUTS.iceHockeyGoal, massKg: SPORT_INPUTS.iceHockeyGoal.mass,
      kind: "iceHockeyGoal",
      bar: 0,
    }), { seed: 1 }),
    faults: "Value outside The posts and the crossbar have a thickness.",
  },
  "field-basketball-hoop": {
    create: () => asPartCase("case", AutoMovieArchetypeBasketballHoop.part({ massKg: SPORT_INPUTS.basketballHoop.mass }), { seed: 1 }),
    promises: [
      {
        name: "the ring's clear opening faces up",
        read: {
          type: "angle",
          from: { site: "rimMouth", axis: "y" },
          to: "y",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  // A hoop held at the middle of another of its rods.
  ...Object.fromEntries(
    [22.5, 67.5].map((hold): [string, IArchetypeCase] => [
      `field-basketball-hoop-held-at-${hold}`,
      {
        create: () => asPartCase("case", AutoMovieArchetypeBasketballHoop.part({ massKg: SPORT_INPUTS.basketballHoop.mass, hold }), { seed: 1 }),
        promises: (["leftRimGrip", "rightRimGrip"] as const).map((site) => ({
          name: `${site} lies ${hold} degrees round from the ring's front`,
          read: { type: "angle", from: { site, axis: "y" }, to: "z" },
          equals: hold,
          within: 1e-9,
        })),
      },
    ]),
  ),
  "field-football-goal": {
    create: () => asPartCase("case", AutoMovieArchetypeFieldGoal.part({ massKg: SPORT_INPUTS.footballGoal.mass, kind: "footballGoal" }), { seed: 1 }),
    promises: [
      {
        name: "the mouth is 7.32 m between the posts",
        read: {
          type: "distance",
          from: { parts: ["post-right"], align: { x: "max" } },
          to: { parts: ["post-left"], align: { x: "min" } },
          along: "x",
        },
        equals: FIELD_GOAL_BANDS.footballGoal.width!.value,
        within: 1e-12,
      },
      {
        name: "the mouth is 2.44 m from the ground to the bar",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["crossbar"], align: { y: "min" } },
          along: "y",
        },
        equals: FIELD_GOAL_BANDS.footballGoal.height!.value,
        within: 1e-12,
      },
    ],
  },
  "field-football-goal-net": {
    create: () => asPartCase("case", AutoMovieArchetypeFieldGoal.part({ massKg: SPORT_INPUTS.footballGoal.mass, kind: "footballGoal" }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("net-rear", "z", "min", -2, 0.003),
      partReaches("net-rear", "z", "max", -0.9, 0.003),
      partReaches("net-rear", "y", "min", 0, 0.003),
      // Its upper edge ends at the crossbar's height, behind its front face: the
      // square twine of 4 mm, leaning, lifts its rear corner over that.
      partReaches("net-rear", "y", "max", FIELD_GOAL_BANDS.footballGoal.height!.value + 0.002 * (AutoMovieGeometryMath.cos(LEAN) + 2 * AutoMovieGeometryMath.sin(LEAN))),
      partReaches("net-top", "z", "min", -0.9, 0.003),
      partReaches("net-top", "y", "center", FIELD_GOAL_BANDS.footballGoal.height!.value, 0.003),
      partReaches("net-left", "x", "center", 3.72, 0.003),
      partReaches("net-left", "z", "min", -2, 0.003),
      partReaches("net-right", "x", "center", -3.72, 0.003),
      partReaches("stay-foot-rear", "y", "min", 0),
    ],
  },
  "field-street-goal": {
    create: () => AutoMovieArchetypeFieldGoal.part({
      section: "round", colors: { frame: "#e3702a" }, width: 1.8, height: 1.2, bar: 0.05, massKg: 9,
      pocket: { base: 0.7, crest: 0.7, pitch: 0.1, stay: 0.012 },
    }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("net-rear", "y", "max", 1.2, 0.005),
      partReaches("post-left", "x", "min", 0.9),
      partReaches("crossbar", "y", "min", 1.2),
      partReaches("net-rear", "z", "center", -0.7, 0.003),
    ],
  },
  "field-goal-without-a-net": {
    create: () => asPartCase("case", AutoMovieArchetypeFieldGoal.part({ ...SPORT_INPUTS.iceHockeyGoal, massKg: SPORT_INPUTS.iceHockeyGoal.mass, kind: "iceHockeyGoal", pocket: null }), { seed: 1 }),
    promises: [partReaches("post-left", "z", "min", -0.025), MASS_PROMISE],
  },
  "field-goal-net-that-leans-forward": {
    create: () => asPartCase("case", AutoMovieArchetypeFieldGoal.part({ massKg: SPORT_INPUTS.footballGoal.mass, kind: "footballGoal", pocket: { base: 0.5, crest: 0.9 } }), { seed: 1 }),
    faults: "Value outside The rear net comes no farther forward at the ground than at the crossbar.",
  },
  "field-yard-hoop-on-its-pole": {
    create: () => asPartCase("case", AutoMovieArchetypeBasketballHoop.part({
      width: 1.1, board: 0.7, thickness: 0.03, height: 2.4, ring: 0.42, bar: 0.016,
      offset: 0.12, massKg: 32, drop: 0.12, pole: { radius: 0.045, behind: 0.5 },
      basket: { loops: 8, length: 0.4, mouth: 0.3 },
    }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("backboard", "y", "min", 2.28),
      partReaches("ring", "y", "max", 2.4),
      partReaches("pole", "y", "max", 2.63),
      partReaches("pole", "z", "center", -0.5),
      // The net starts at the ring's underside and narrows below it.
      partReaches("net-0", "y", "max", 2.384, 0.004),
      partReaches("net-0", "z", "max", 0.33 + 0.218 * AutoMovieGeometryMath.cos(Math.PI / 8), 0.004),
      partReaches("net-4", "z", "min", 0.33 - 0.218 * AutoMovieGeometryMath.cos(Math.PI / 8), 0.004),
    ],
  },
  "field-hoop-with-a-bare-ring": {
    create: () => asPartCase("case", AutoMovieArchetypeBasketballHoop.part({ massKg: SPORT_INPUTS.basketballHoop.mass, basket: null }), { seed: 1 }),
    promises: [partReaches("ring", "y", "max", 3.05), MASS_PROMISE],
  },
  "field-hoop-pole-in-the-board": {
    create: () => asPartCase("case", AutoMovieArchetypeBasketballHoop.part({ massKg: SPORT_INPUTS.basketballHoop.mass, pole: { radius: 0.06, behind: 0.05 } }), { seed: 1 }),
    faults: true,
  },
  "field-pool-edge-deck": {
    create: () => asPartCase("case", AutoMovieArchetypePoolEdge.part({ ...SPORT_INPUTS.poolEdge, massKg: SPORT_INPUTS.poolEdge.mass }), { seed: 1 }),
    promises: [
      {
        name: "the water line is 0.3 m below the deck",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "water" },
          along: "y",
        },
        equals: -0.3,
        within: 1e-9,
      },
      {
        name: "the wall drops 1.35 m past the water to the pool's floor",
        read: {
          type: "distance",
          from: { site: "water" },
          to: { parts: ["wall"], align: { y: "min" } },
          along: "y",
        },
        equals: -1.35,
        within: 1e-9,
      },
    ],
  },
  "field-putting-green": {
    create: () => asPartCase("case", AutoMovieArchetypePuttingGreen.part({ ...SPORT_INPUTS.puttingGreen, massKg: SPORT_INPUTS.puttingGreen.mass }), { seed: 4 }),
    promises: [
      {
        name: "the cup bottoms 4 in below the green",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["cupBottom"], align: { y: "max" } },
          along: "y",
        },
        equals: -4 * INCH,
        within: 1e-9,
      },
      {
        name: "the hole is 4.25 in across",
        read: { type: "extent", parts: ["cupBottom"], along: "x" },
        equals: PUTTING_GREEN_HOLE.diameter,
        within: 1e-9,
      },
    ],
  },
  "field-miniature-golf-hole": {
    create: () => AutoMovieArchetypePuttingGreen.part({
      side: 2, massKg: 60, hole: { diameter: 0.14, depth: 0.08, floor: 0.01 },
    }),
    promises: [
      partReaches("cupBottom", "y", "max", -0.08),
      partReaches("cupBottom", "x", "max", 0.07),
      partReaches("turf", "y", "min", -0.09),
      MASS_PROMISE,
    ],
  },
  "field-tennis-net": {
    create: () => asPartCase("case", AutoMovieArchetypeTennisNet.part({ massKg: SPORT_INPUTS.tennisNet.mass }), { seed: 1 }),
    promises: [
      {
        name: "the panels span the posts, 0.914 m outside the doubles court on each side",
        read: { type: "extent", parts: ["net-left", "net-right"], along: "x" },
        equals: 10.97 + 2 * TENNIS_NET_BANDS.offset!.value,
        within: 1e-9,
      },
      {
        name: "the net's lowest point is the 0.914 m centre height",
        read: { type: "distance", from: { at: {} }, to: { site: "top" }, along: "y" },
        equals: TENNIS_NET_BANDS.height!.value,
        within: 1e-9,
      },
      // What stops the ball rises with the cord to the posts.
      partReaches("net-left", "y", "max", 1.07),
      partReaches("net-right", "y", "max", 1.07),
      partReaches("net-left", "y", "min", 0),
    ],
  },
  "field-short-court-net": {
    create: () => asPartCase("case", AutoMovieArchetypeTennisNet.part({
      width: 6, height: 0.8, post: 0.9, offset: 0.3, bar: 0.08, massKg: 12,
      build: { cord: 0.006, strap: 0.04, above: 0.01, tape: 0.05 },
    }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("net-left", "x", "max", 3.3),
      partReaches("net-left", "y", "max", 0.9),
      partReaches("post-left", "y", "max", 0.91),
      partReaches("net-strap", "x", "max", 0.02, 1e-6),
    ],
  },
  "field-children-volleyball-net": {
    create: () => asPartCase("case", AutoMovieArchetypeVolleyballNet.part({
      width: 6.4, height: 2, board: 0.8, offset: 0.4, post: 2.1, massKg: 22,
      postDiameter: 0.08, meshDepth: 0.004, antennaRadius: 0.005,
      build: { side: 2.8, antenna: 0.6, band: 0.05 },
    }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("net", "y", "min", 1.2),
      partReaches("net", "y", "max", 2),
      partReaches("net-twine", "x", "max", 3.2, 0.003),
      partReaches("net-band", "y", "min", 1.95),
      partReaches("antenna-left", "y", "max", 2.6),
      partReaches("post-left", "x", "min", 3.16, 1e-3),
    ],
  },
  "field-volleyball-net-of-a-class-and-own-sizes": {
    create: () => asPartCase("case", AutoMovieArchetypeVolleyballNet.part({
      massKg: SPORT_INPUTS.volleyballNet.mass,
      sizes: "specimen", net: "men", width: 6.4, height: 2, board: 0.8, offset: 0.4, post: 2.1,
    }), { seed: 1 }),
    faults: true,
  },
  "field-volleyball-net-men": {
    create: () => asPartCase("case", AutoMovieArchetypeVolleyballNet.part({ massKg: SPORT_INPUTS.volleyballNet.mass, net: "men" }), { seed: 1 }),
    promises: [
      {
        name: "the net's top is 2.43 m above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["net"], align: { y: "max" } },
          along: "y",
        },
        equals: VOLLEYBALL_NET_CLASSES.men.height,
        within: 1e-9,
      },
      {
        name: "the net is as long as the FIVB allows, 9.50 to 10 m",
        read: { type: "extent", parts: ["net"], along: "x" },
        least: 9.5,
        most: 10,
      },
    ],
  },
  "field-starting-block": {
    create: () => asPartCase("case", AutoMovieArchetypeStartingBlock.part({ ...SPORT_INPUTS.startingBlock }), { seed: 1 }),
    promises: [
      {
        name: "the rail runs back from its front end at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rail"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the rail stands on the track",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rail"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the front plate stands against the rail on the runner's right",
        read: {
          type: "distance",
          from: { parts: ["rail"], align: { x: "min" } },
          to: { parts: ["frontClamp/plate"], align: { x: "max" } },
          along: "x",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the rear plate stands against the rail on the runner's left",
        read: {
          type: "distance",
          from: { parts: ["rail"], align: { x: "max" } },
          to: { parts: ["rearClamp/plate"], align: { x: "min" } },
          along: "x",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "each plate's foot rests on the top of the rail",
        read: {
          type: "distance",
          from: { parts: ["rail"], align: { y: "max" } },
          to: { parts: ["frontClamp/plate"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the rear foot plate is the spacing behind the front one",
        read: {
          type: "distance",
          from: { parts: ["frontClamp/plate"], align: { z: "min" } },
          to: { parts: ["rearClamp/plate"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "spacing" }, times: -1 },
        within: 1e-6,
      },
      {
        name: "the front plate's face leans back by the set angle",
        read: {
          type: "angle",
          from: { site: "front", axis: "y" },
          to: "z",
        },
        equals: { read: { type: "dimension", id: "angle" } },
        within: 1e-6,
      },
      {
        name: "the rear plate's face leans back by the set angle",
        read: {
          type: "angle",
          from: { site: "rear", axis: "y" },
          to: "z",
        },
        equals: { read: { type: "dimension", id: "angle" } },
        within: 1e-6,
      },
      {
        name: "the two plate faces are parallel",
        read: {
          type: "angle",
          from: { site: "front", axis: "y" },
          to: { site: "rear", axis: "y" },
        },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "field-starting-block-own-sizes": {
    create: () => ownBlock(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "rail", ["rail"]),
      spanPromise("y", "railHeight", ["rail"]),
      spanPromise("z", "railLength", ["rail"]),
      spanPromise("z", "clampLength", ["rearClamp/clamp"]),
      spanPromise("y", "clampHeight", ["rearClamp/clamp"]),
      spanPromise("x", "plateWidth", ["frontClamp/cover"]),
      facingPromise("front", "z", 30),
      facingPromise("rear", "z", 20),
      partReaches("spike1", "y", "min", -0.012),
      partReaches("spike3", "y", "max", 0),
      partReaches("frontClamp/clamp", "z", "max", -0.15),
      partReaches("rearClamp/clamp", "z", "max", -0.45),
      partReaches("rearClamp/plate", "y", "min", 0.045, 1e-6),
      partReaches("rearClamp/plate", "x", "min", 0.03, 1e-6),
    ],
  },
  "field-starting-block-left-foot-in-front": {
    create: () => ownBlock({ frontFoot: "left" }),
    promises: [
      partReaches("frontClamp/plate", "x", "min", 0.03, 1e-6),
      partReaches("rearClamp/plate", "x", "max", -0.03, 1e-6),
      partReaches("frontClamp/clamp", "z", "max", -0.15),
      facingPromise("front", "z", 30),
    ],
  },
  "field-starting-block-plates-apart": {
    create: () => ownBlock(),
    state: travelEndState({ frontSlide: "travel", rearSlide: "reverse" }),
    promises: [
      partReaches("frontClamp/clamp", "z", "max", 0),
      partReaches("rearClamp/clamp", "z", "min", -0.7),
    ],
  },
  "field-starting-block-plates-together": {
    create: () => ownBlock(),
    state: travelEndState({ frontSlide: "reverse", rearSlide: "travel" }),
    promises: [
      partReaches("frontClamp/clamp", "z", "min", -0.325),
      partReaches("rearClamp/clamp", "z", "max", -0.325),
    ],
  },
  ...faultyCases(ownBlock, {
    "field-starting-block-overturned-plate": [{ angle: 95 }, "Footplate tilt from upright"],
    "field-starting-block-without-a-rail": [{ rail: undefined }, "The rail has a width."],
    "field-starting-block-of-a-maker-resized": [
      { model: "PBS-01" },
      "Value differs from the one of PBS-01",
    ],
  }),
  "field-ice-patch": {
    create: () => asPartCase("case", AutoMovieArchetypeIcePatch.part({ width: 2.4, length: 4, thickness: 0.025 }), { seed: 1 }),
    promises: [
      {
        name: "the ice surface lies at local Y zero",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the slab extends down by its thickness",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "thickness" }, times: -1 },
        within: 1e-9,
      },
      {
        name: "the ice spans its width across and length along",
        read: { type: "extent", along: "x" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the ice runs its length along Z",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
    ],
  },
  "field-ice-patch-zero-width-faulty": {
    create: () => asPartCase("case", AutoMovieArchetypeIcePatch.part({ width: 0, length: 4, thickness: 0.025 }), { seed: 1 }),
    faults: true,
  },
  "field-putting-green-zero-side-faulty": {
    create: () => asPartCase("case", AutoMovieArchetypePuttingGreen.part({ ...SPORT_INPUTS.puttingGreen, massKg: SPORT_INPUTS.puttingGreen.mass, side: 0 }), { seed: 4 }),
    faults: true,
  },
  "field-throwing-circle-shot": {
    create: () => asPartCase("case", AutoMovieArchetypeThrowingCircle.part({ ...SPORT_INPUTS.throwingCircle, massKg: SPORT_INPUTS.throwingCircle.mass, event: "shot" }), { seed: 1 }),
    promises: [
      {
        name: "the thrower stands on the circle's top, its line above the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "circle" },
          along: "y",
        },
        equals: SPORT_INPUTS.throwingCircle.lineHeight,
        within: 1e-9,
      },
      {
        name: "the circle's width is its inside diameter",
        read: { type: "size", site: "circle", of: "width" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the circle's depth is its inside diameter",
        read: { type: "size", site: "circle", of: "depth" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
    ],
  },
  "field-throwing-circle-practice": {
    create: () => shotCircle(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("circle", { x: 0, y: 0.01, z: 0 }),
      partReaches("rim", "y", "max", 0.025),
      partReaches("rim", "x", "max", 1.08),
      partReaches("leftLine", "x", "max", 1.98),
      partReaches("rightLine", "x", "min", -1.98),
      partReaches("leftLine", "y", "max", 0.025),
      partReaches("leftLine", "z", "min", 0),
      partReaches("leftLine", "z", "max", 0.06),
      partReaches("stopBoard", "x", "max", 0.535),
      partReaches("stopBoard", "y", "min", 0.025),
      partReaches("stopBoard", "y", "max", 0.12),
      partReaches("stopBoard", "z", "min", 1.07 * AutoMovieGeometryMath.cos(30 * DEGREE)),
      partReaches("stopBoard", "z", "max", 1.27),
      partReaches("stopFoot", "z", "min", 1.08),
      liesOn("stopBoard", "stopFoot"),
      liesOn("stopBoard", "rim"),
      partReaches("leftSectorLine", "y", "max", 0.003),
      partReaches("leftSectorLine", "x", "min", 1.5 * AutoMovieGeometryMath.sin(20 * DEGREE)),
      partReaches("leftSectorLine", "z", "max", 9.5 * AutoMovieGeometryMath.cos(20 * DEGREE)),
      partReaches("rightSectorLine", "x", "max", -1.5 * AutoMovieGeometryMath.sin(20 * DEGREE)),
    ],
  },
  "field-throwing-circle-of-its-author": {
    create: () =>
      AutoMovieArchetypeThrowingCircle.part({ massKg: 70, lineHeight: 0.01, diameter: 1.8 }),
    promises: [
      RESTING_PROMISE,
      partReaches("rim", "x", "max", 0.906),
      // The lines begin clear of the circle, whose size is its author's.
      partReaches("leftSectorLine", "x", "min", 1.03 * AutoMovieGeometryMath.sin(17.46 * DEGREE)),
    ],
  },
  "field-throwing-circle-wider-than-the-rule": {
    create: () => shotCircle({ diameter: 2.2 }),
    promises: [RESTING_PROMISE, partReaches("rim", "x", "max", 1.11)],
  },
  ...faultyCases(shotCircle, {
    "field-throwing-circle-board-in-the-rim": [
      { stopHeight: 0.014 },
      "Extrusion depth must be positive",
    ],
    "field-throwing-circle-board-thinner-than-the-rim": [
      { stopWidth: 0.009 },
      "Expected a positive depth.",
    ],
    "field-throwing-circle-sector-through-the-board": [
      { sectorNear: 1.3 },
      "into stopFoot",
    ],
  }),
  "field-throwing-runway-narrow": {
    create: () => javelinRunway(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("arc", { x: 0, y: 0.01, z: 0 }),
      partReaches("runway", "z", "min", -32),
      partReaches("runway", "z", "max", 0),
      partReaches("arc", "z", "max", 0.08),
      partReaches("arc", "y", "max", 0.01),
      partReaches("leftEdgeLine", "x", "min", 1.5),
      partReaches("leftEdgeLine", "x", "max", 1.54),
      partReaches("leftEdgeLine", "z", "min", -32),
      partReaches("leftEndLine", "x", "max", 2.3),
      partReaches("leftEndLine", "z", "min", 6 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.asin(1.5 / 6)) - 6),
      partReaches("rightEndLine", "x", "min", -2.3),
      partReaches("leftSectorLine", "x", "min", 6.08 * (1.5 / 6)),
      partReaches(
        "rightSectorLine",
        "z",
        "max",
        16.08 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.asin(1.5 / 6)) - 6,
      ),
    ],
  },
  "field-throwing-runway-shorter-than-the-rule": {
    create: () => javelinRunway({ length: 20 }),
    promises: [RESTING_PROMISE, partReaches("runway", "z", "min", -20)],
  },
  ...faultyCases(javelinRunway, {
    "field-throwing-runway-with-a-sector-of-its-own": [
      { sector: 40 },
      "Only an option that is not chosen has this measurement.",
    ],
  }),
  "field-throwing-circle-javelin": {
    create: () => asPartCase("case", AutoMovieArchetypeThrowingCircle.part({ ...SPORT_INPUTS.throwingCircle, massKg: SPORT_INPUTS.throwingCircle.mass, event: "javelin" }), { seed: 1 }),
    promises: [
      {
        name: "the javelin runway ends over the origin on the arc's middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "arc" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the arc lies on the runway's top",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "arc" },
          along: "y",
        },
        equals: SPORT_INPUTS.throwingCircle.lineHeight,
        within: 1e-9,
      },
      {
        name: "the arc's width is the runway width",
        read: { type: "size", site: "arc", of: "width" },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the arc's depth is its radius",
        read: { type: "size", site: "arc", of: "depth" },
        equals: { read: { type: "dimension", id: "radius" } },
        within: 1e-9,
      },
    ],
  },
  "field-water-polo-goal": {
    create: () => asPartCase("case", AutoMovieArchetypeWaterPoloGoal.part({ ...SPORT_INPUTS.waterPoloGoal, massKg: SPORT_INPUTS.waterPoloGoal.mass }), { seed: 1 }),
    promises: [
      {
        name: "the mouth is 3 m between the posts",
        read: {
          type: "distance",
          from: { parts: ["post-right"], align: { x: "max" } },
          to: { parts: ["post-left"], align: { x: "min" } },
          along: "x",
        },
        equals: 3,
        within: 1e-9,
      },
      {
        name: "the bar is 0.90 m above the water",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["crossbar"], align: { y: "min" } },
          along: "y",
        },
        equals: WATER_POLO_GOAL_BANDS.height!.value,
        within: 1e-9,
      },
    ],
  },
};
