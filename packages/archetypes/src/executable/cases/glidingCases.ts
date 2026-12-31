import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { ICE_SKATE_REFERENCE } from "../../internal/sport-implements/ICE_SKATE_REFERENCE";
import { RUNNER_SLED_MODELS } from "../../internal/sport-implements/RUNNER_SLED_MODELS";
import { SKI_REFERENCE } from "../../internal/sport-implements/SKI_REFERENCE";
import { SNOWBOARD_REFERENCE } from "../../internal/sport-implements/SNOWBOARD_REFERENCE";
import { SPORT_INPUTS } from "./internal/SPORT_INPUTS";
import { AutoMovieArchetypeIceSkate } from "../../templates/sport/equipment/AutoMovieArchetypeIceSkate";
import * as LegacyRunnerSled from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { AutoMovieArchetypeRunnerSled } from "../../templates/sport/equipment/AutoMovieArchetypeRunnerSled";
import * as LegacySkateboard from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { AutoMovieArchetypeSkateboard } from "../../templates/sport/equipment/AutoMovieArchetypeSkateboard";
import * as LegacySki from "../../models/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeSki } from "../../templates/sport/equipment/AutoMovieArchetypeSki";
import { AutoMovieArchetypeSnowboard } from "../../templates/sport/equipment/AutoMovieArchetypeSnowboard";
import { AutoMovieArchetypeSurfboard } from "../../templates/sport/equipment/AutoMovieArchetypeSurfboard";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import { asPartCase } from "./internal/asPartCase";

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

/** One pound, kilograms. */
const POUND: number = AutoMovieArchetypeUnits.POUND;

/** An author's own longboard with three fins, its rider set back. */
const ownSurfboard = (
  changes: Partial<AutoMovieArchetypeSurfboard.IPartParams> = {},
) =>
  AutoMovieArchetypeSurfboard.part({
    model: "specimen",
    fins: "thruster",
    massKg: 5.5,
    length: 2.4,
    width: 0.56,
    thickness: 0.07,
    deckLength: 1.5,
    deckWidth: 0.46,
    frontWidth: 0.52,
    rearWidth: 0.53,
    noseWidth: 0.44,
    tailWidth: 0.42,
    tipWidth: 0.1,
    tailBlock: 0.2,
    tipThickness: 0.025,
    noseRise: 0.04,
    noseRocker: 0.135,
    tailRise: 0.012,
    tailRocker: 0.055,
    railRound: 0.02,
    footLength: 0.15,
    palmLength: 0.2,
    palmWidth: 0.1,
    trunkLength: 0.7,
    rearFoot: 0.6,
    palmAhead: 0.4,
    palmSpacing: 0.34,
    proneBehind: 0.2,
    finHeight: 0.12,
    finBase: 0.1,
    finTip: 0.03,
    finSweep: 0.08,
    finThickness: 0.008,
    finRoot: 0.01,
    finInset: 0.12,
    sideFinInset: 0.3,
    sideFinSpacing: 0.3,
    finMass: 0.08,
    ...changes,
  });

/** An author's own figure-like skate: a longer runner, a deeper hollow. */
const iceSkate = (changes: Partial<AutoMovieArchetypeIceSkate.IPartParams> = {}) =>
  AutoMovieArchetypeIceSkate.part({
    massKg: 0.9,
    width: 0.09,
    sole: 0.03,
    collar: 0.15,
    holder: 0.035,
    steel: 0.02,
    thickness: 0.004,
    foot: 0.23,
    blade: 0.29,
    wall: 0.005,
    quarter: 0.06,
    cuffLength: 0.11,
    cuffWidth: 0.075,
    toe: 0.07,
    flex: 20,
    holderLength: 0.06,
    holderWidth: 0.03,
    holderSpacing: 0.12,
    hollow: 0.01,
    rocker: 2.1,
    ...changes,
  });

/** An author's own small sled for a child. */
const runnerSled = (
  changes: Partial<LegacyRunnerSled.AutoMovieArchetypeRunnerSled.IParams> = {},
) =>
  LegacyRunnerSled.AutoMovieArchetypeRunnerSled.create({
    model: "specimen",
    length: 0.9,
    width: 0.4,
    height: 0.14,
    mass: 4,
    barDepth: 0.04,
    deckThickness: 0.015,
    inset: 0.06,
    kneeLength: 0.025,
    nose: 0.15,
    runnerWidth: 0.01,
    runnerHeight: 0.02,
    seat: 0.15,
    kneeInset: 0.1,
    steer: 8,
    ...changes,
  });

/** An author's own board on tall wheels that just clear the leaned deck. */
const skateboard = (
  changes: Partial<LegacySkateboard.AutoMovieArchetypeSkateboard.IParams> = {},
) =>
  LegacySkateboard.AutoMovieArchetypeSkateboard.create({
    model: "specimen",
    width: 0.24,
    length: 0.76,
    wheelbase: 0.36,
    mass: 2.6,
    tread: 0.04,
    baseplate: 0.07,
    thickness: 0.013,
    truck: 0.065,
    wheel: 0.058,
    nose: 0.15,
    tail: 0.14,
    kick: 25,
    corner: 0.09,
    pop: 0.04,
    lean: 20,
    pivot: 40,
    ...changes,
  });

/** An author's own short, soft-tipped ski. */
const ski = (changes: Partial<LegacySki.AutoMovieArchetypeSki.IParams> = {}) =>
  LegacySki.AutoMovieArchetypeSki.create({
    size: "specimen",
    length: 1.2,
    thickness: 0.02,
    mass: 1.1,
    tip: 0.11,
    waist: 0.075,
    tail: 0.1,
    stance: 0.03,
    tipLength: 0.16,
    tipRise: 0.07,
    tailLength: 0.07,
    tailRise: 0.015,
    camber: 0.004,
    soleLength: 0.26,
    ...changes,
  });

/** An author's own narrow board for a rider who leads with the right foot. */
const snowboard = (
  changes: Partial<AutoMovieArchetypeSnowboard.IPartParams> = {},
) =>
  AutoMovieArchetypeSnowboard.part({
    massKg: 2.4,
    hip: 0.27,
    tip: 0.15,
    thickness: 0.01,
    rise: 0.05,
    length: 1.38,
    waist: 0.23,
    stance: 0.46,
    padDepth: 0.12,
    instep: 0.12,
    goofy: true,
    ...changes,
  });

/** The boards, skis, skates and sleds that glide on snow, ice or tarmac. */
export const glidingCases: Readonly<Record<string, IArchetypeCase>> = {
  "gliding-ice-skate": {
    create: () => asPartCase("case", AutoMovieArchetypeIceSkate.part({ ...SPORT_INPUTS.iceSkate, massKg: SPORT_INPUTS.iceSkate.mass }), { seed: 1 }),
    promises: [
      {
        name: "the runner is the size guide's 0.263 m long",
        read: { type: "extent", parts: ["runner"], along: "z" },
        equals: ICE_SKATE_REFERENCE.blade,
        within: 1e-12,
      },
      {
        name: "the boot is the size guide's 0.252 m long",
        read: { type: "extent", parts: ["boot"], along: "z" },
        equals: ICE_SKATE_REFERENCE.foot,
        within: 1e-12,
      },
      {
        name: "the runner's edges stand on the ice",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["edge-left", "edge-right"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the hollow lies a sixteenth of the steel's square over 12.7 mm deep",
        read: {
          type: "distance",
          from: { site: "blade" },
          to: { parts: ["runner"], align: { y: "min" } },
          along: "y",
        },
        equals: (SPORT_INPUTS.iceSkate.thickness * SPORT_INPUTS.iceSkate.thickness) / (8 * ICE_SKATE_REFERENCE.hollow),
        within: 1e-9,
      },
      ...(["ankle-shell", "quarter"] as const).map((part) => ({
        name: `the ${part} ends flush with the back of the sole`,
        read: {
          type: "distance" as const,
          from: { parts: ["boot"], align: { z: "min" as const } },
          to: { parts: [part], align: { z: "min" as const } },
          along: "z" as const,
        },
        equals: 0,
        within: 1e-9,
      })),
    ],
  },
  "gliding-ice-skate-authored": {
    create: () => iceSkate(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("z", "blade", ["runner"]),
      spanPromise("z", "foot", ["boot"]),
      spanPromise("x", "width", ["boot"]),
      spanPromise("x", "thickness", ["edge-left", "edge-right"]),
      ...placedAt("leftEdge", { x: 0.002, y: 0, z: 0 }),
      ...placedAt("rightEdge", { x: -0.002, y: 0, z: 0 }),
      ...placedAt("boot", { y: 0.085, z: -0.0575 }),
      {
        name: "the runner's ends rise off the ice by its 2.1 m rocker",
        read: {
          type: "extent",
          parts: ["edge-left"],
          along: "y",
        },
        equals: (0.29 * 0.29) / (8 * 2.1) + (0.004 * 0.004) / (8 * 0.01),
        within: 1e-9,
      },
      partReaches("ankle-shell", "z", "min", -0.115),
      partReaches("toe-cap", "z", "max", 0.115),
    ],
  },
  "gliding-ice-skate-leaning": {
    create: () => iceSkate(),
    state: travelEndState("ankle"),
    promises: [
      travelPromise("ankle"),
      {
        name: "the shell's top leans toward the toe",
        read: {
          type: "distance",
          from: { parts: ["boot"] },
          to: { parts: ["ankle-shell"], align: { z: "max" } },
          along: "z",
        },
        least: 0.015,
      },
      {
        name: "the shell's heel stays seated on the quarter without lifting",
        read: {
          type: "distance",
          from: { parts: ["quarter"], align: { y: "max" } },
          to: { parts: ["ankle-shell"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the shell's base stays flush with the back of the sole",
        read: {
          type: "distance",
          from: { parts: ["boot"], align: { z: "min" } },
          to: { parts: ["ankle-shell"], align: { z: "min" } },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(iceSkate, {
    "gliding-ice-skate-hollow-narrower-than-the-steel": [
      { hollow: 0.0015 },
      "The hollow's arc is as wide as the steel.",
    ],
    "gliding-ice-skate-ground-through": [
      { steel: 0.005 },
      "Steel is left over the rocker and the hollow.",
    ],
    "gliding-ice-skate-toe-cap-under-the-shell": [
      { toe: 0.13 },
      "toe-cap enters",
    ],
    "gliding-ice-skate-shell-wider-than-the-boot": [
      { cuffWidth: 0.1 },
      "over the edge of a face of",
    ],
    "gliding-ice-skate-toe-cap-into-the-heel": [
      { toe: 0.2 },
      "The toe cap ends ahead of the heel's round.",
    ],
    "gliding-ice-skate-without-room-for-a-leg": [
      { wall: 0.04 },
      "A leg fits inside the ankle shell.",
    ],
    "gliding-ice-skate-holders-past-the-runner": [
      { holderSpacing: 0.24 },
      "Both holders stand on the runner.",
    ],
    "gliding-ice-skate-holders-in-each-other": [
      { holderSpacing: 0.05 },
      "holder-front enters",
    ],
    "gliding-ice-skate-holders-wider-than-the-boot": [
      { holderWidth: 0.1 },
      "over the edge of a face of",
    ],
  }),
  "gliding-runner-sled-54": {
    create: () => asPartCase("case", AutoMovieArchetypeRunnerSled.part({ ...SPORT_INPUTS.runnerSled, model: "flexibleFlyer54" }), { seed: 1 }),
    promises: [
      {
        name: "the sled is 54 in long, deck to steering bar",
        read: { type: "extent", parts: ["deck", "steeringBar"], along: "z" },
        equals: 54 * INCH,
        within: 1e-9,
      },
      {
        name: "the sled weighs its 13 lb shipping weight",
        read: { type: "mass" },
        equals: 13 * POUND,
        within: 1e-9,
      },
      {
        name: "the deck's top is 6.5 in above the snow",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["deck"], align: { y: "max" } },
          along: "y",
        },
        equals: RUNNER_SLED_MODELS.flexibleFlyer54.height,
        within: 1e-9,
      },
    ],
  },
  "gliding-runner-sled-specimen": {
    create: () => runnerSled(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("z", "length", ["deck", "steeringBar"]),
      spanPromise("x", "width"),
      partReaches("deck", "y", "max", 0.14),
      ...placedAt("leftRail", { x: 0.2, y: 0.14, z: -0.3 }),
      ...placedAt("leftFoot", { x: 0.14, z: 0.41 }),
      ...placedAt("rightFoot", { x: -0.14, z: 0.41 }),
      {
        name: "the end knees stand 10 cm in from the runner's ends",
        read: {
          type: "distance",
          from: { parts: ["leftKneeRear"] },
          to: { parts: ["leftKneeFront"] },
          along: "z",
        },
        equals: 0.75 - 2 * 0.1,
        within: 1e-9,
      },
    ],
  },
  "gliding-runner-sled-steered-left": {
    create: () => runnerSled(),
    state: travelEndState("steering"),
    promises: [
      travelPromise("steering"),
      {
        name: "the right foot's end of the bar runs ahead of the left one's",
        read: {
          type: "distance",
          from: { site: "leftFoot" },
          to: { site: "rightFoot" },
          along: "z",
        },
        equals: 0.28 * AutoMovieGeometryMath.sin((8 * Math.PI) / 180),
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(runnerSled, {
    "gliding-runner-sled-specimen-without-a-width": [
      { width: undefined },
      "The author's sled has a width.",
    ],
    "gliding-runner-sled-without-knees": [
      { height: 0.03 },
      "Expected a positive height.",
    ],
    "gliding-runner-sled-runners-that-meet": [
      { inset: 0.2 },
      "leftRunner enters",
    ],
    "gliding-runner-sled-runners-that-cross": [
      { inset: 0.26 },
      "over the edge of a face of",
    ],
    "gliding-runner-sled-runners-beside-the-deck": [
      { inset: 0.004 },
      "over the edge of a face of",
    ],
    "gliding-runner-sled-bar-on-the-deck": [
      { barDepth: 0.2 },
      "steeringBar enters",
    ],
    "gliding-runner-sled-knees-off-the-runner": [
      { kneeInset: 0.01 },
      "over the edge of a face of",
    ],
    "gliding-runner-sled-knees-in-each-other": [
      { kneeInset: 0.36 },
      "leftKneeRear enters",
    ],
    "gliding-runner-sled-rider-ahead-of-the-deck": [
      { seat: 0.8 },
      "leftRail ",
    ],
    "gliding-runner-sled-listed-model-of-another-weight": [
      { model: "flexibleFlyer48" },
      "Value differs from the one of flexibleFlyer48",
    ],
  }),
  "gliding-skateboard": {
    create: () => asPartCase("case", AutoMovieArchetypeSkateboard.part({ ...SPORT_INPUTS.skateboard, massKg: SPORT_INPUTS.skateboard.mass, model: "8.5x33.5" }), { seed: 1 }),
    promises: [
      {
        name: "a wheel stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-front-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the axles are the read 15 in wheelbase apart",
        read: {
          type: "distance",
          from: { parts: ["wheel-front-left"] },
          to: { parts: ["wheel-back-left"] },
          along: "z",
        },
        equals: 15 * INCH,
        within: 1e-9,
      },
      spanPromise("z", "length", ["deck", "nose-kick", "tail-kick"]),
      MASS_PROMISE,
    ],
  },
  "gliding-skateboard-specimen": {
    create: () => skateboard(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("z", "length", ["deck", "nose-kick", "tail-kick"]),
      spanPromise("x", "width", ["deck"]),
      {
        name: "the wheels stand flush with the deck's sides",
        read: {
          type: "extent",
          parts: ["wheel-front-left", "wheel-front-right"],
          along: "x",
        },
        equals: { read: { type: "dimension", id: "width" } },
        within: 1e-9,
      },
      {
        name: "the tail's end rises by its length times the sine of 25 degrees",
        read: {
          type: "distance",
          from: { parts: ["deck"], align: { y: "min" } },
          to: { site: "tailFace" },
          along: "y",
        },
        equals: 0.14 * AutoMovieGeometryMath.sin((25 * Math.PI) / 180),
        within: 1e-9,
      },
      {
        name: "the popping foot stands 4 cm down the tail from its end",
        read: {
          type: "distance",
          from: { site: "tail" },
          to: { site: "tailStance" },
        },
        equals: 0.04,
        within: 1e-9,
      },
      ...placedAt("frontStance", { x: 0, z: -0.18 }),
    ],
  },
  "gliding-skateboard-leaned-right": {
    create: () => skateboard(),
    state: { frontLean: -20, backLean: 20 },
    promises: [
      travelPromise("frontLean", "reverse"),
      travelPromise("backLean"),
      {
        name: "the front axle's left end runs ahead, so the board steers right",
        read: {
          type: "distance",
          from: { site: "frontRightWheelRest" },
          to: { site: "frontLeftWheelRest" },
          along: "z",
        },
        most: -0.04,
      },
      {
        name: "the back axle's right end runs ahead",
        read: {
          type: "distance",
          from: { site: "rearLeftWheelRest" },
          to: { site: "rearRightWheelRest" },
          along: "z",
        },
        most: -0.04,
      },
      {
        name: "the deck lies lower over its right wheels",
        read: {
          type: "distance",
          from: { site: "frontLeftWheelRest" },
          to: { site: "frontRightWheelRest" },
          along: "y",
        },
        least: 0.04,
      },
    ],
  },
  "gliding-skateboard-wheel-turned": {
    create: () => skateboard(),
    state: { "front-left-spin": 90 },
    promises: [
      {
        name: "the wheel turned a quarter about its axle still stands on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["wheel-front-left"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-3,
      },
    ],
  },
  ...faultyCases(skateboard, {
    "gliding-skateboard-specimen-without-a-length": [
      { length: undefined },
      "The author's deck has a length.",
    ],
    "gliding-skateboard-trucks-past-the-flat": [
      { wheelbase: 0.45 },
      "over the edge of a face of",
    ],
    "gliding-skateboard-corners-that-cross": [
      { corner: 0.13 },
      "The rounded corners of an end lie side by side.",
    ],
    "gliding-skateboard-wheel-in-the-deck": [
      { wheel: 0.14 },
      "wheel-front-left enters",
    ],
    "gliding-skateboard-wheel-that-bites-the-leaned-deck": [
      { truck: 0.06 },
      "wheel-front-left enters",
    ],
    "gliding-skateboard-foot-off-the-tail": [
      { pop: 0.08 },
      "over the edge of a face of",
    ],
    "gliding-skateboard-listed-deck-of-another-width": [
      { model: "8.5x33.5" },
      "Value differs from the one of 8.5x33.5",
    ],
  }),
  "gliding-ski-163": {
    create: () => asPartCase("case", AutoMovieArchetypeSki.part({ size: "163cm" }), { seed: 1 }),
    promises: [
      {
        name: "the ski is its listed 1.63 m long",
        read: { type: "extent", along: "z" },
        equals: 1.63,
        within: 1e-12,
      },
      {
        name: "the ski weighs the 175 cm ski's 1840 g for each metre",
        read: { type: "mass" },
        equals: SKI_REFERENCE.linearMass * 1.63,
        within: 1e-9,
      },
      {
        name: "the unloaded ski touches the snow",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the boot's stance is the maker's 20 mm behind centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "stance" },
          along: "z",
        },
        equals: 0.02,
        within: 1e-12,
      },
    ],
  },
  "gliding-ski-specimen": {
    create: () => ski(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("z", "length", ["ski"]),
      spanPromise("x", "tip", ["ski"]),
      {
        name: "the shovel turns up to its height",
        read: { type: "extent", parts: ["ski"], along: "y" },
        equals: {
          read: { type: "dimension", id: "tipRise" },
          plus: { read: { type: "dimension", id: "endThickness" } },
        },
        within: 1e-9,
      },
      ...placedAt("stance", { x: 0, y: 0.024, z: 0.03 }),
      ...placedAt("rest", { y: 0.004, z: 0.03 }),
      ...placedAt("leftEdge", { x: -0.0375 }),
      ...placedAt("rightEdge", { x: 0.0375 }),
      {
        name: "the boot's sole fits between the toe and the heel piece",
        read: { type: "gap", from: ["toe-piece"], to: ["heel-piece"] },
        equals: 0.26,
        within: 1e-6,
      },
      spanPromise("z", "bindingLength", ["toe-piece"]),
      spanPromise("x", "bindingWidth", ["heel-piece"]),
    ],
  },
  ...faultyCases(ski, {
    "gliding-ski-specimen-without-a-length": [
      { length: undefined },
      "The author's ski has a length.",
    ],
    "gliding-ski-binding-on-the-tip": [
      { stance: -0.25 },
      "The binding stands behind the turned-up tip.",
    ],
    "gliding-ski-tip-as-long-as-the-binding": [
      { tipLength: 0.45 },
      "The binding stands behind the turned-up tip.",
    ],
    "gliding-ski-tail-as-long-as-the-binding": [
      { tailLength: 0.4 },
      "The binding stands ahead of the turned-up tail.",
    ],
    "gliding-ski-listed-size-of-another-length": [
      { size: "175cm" },
      "Value differs from the one of 175cm",
    ],
  }),
  "gliding-surfboard": {
    create: () => asPartCase("case", AutoMovieArchetypeSurfboard.part({ ...SPORT_INPUTS.surfboard, massKg: SPORT_INPUTS.surfboard.mass }), { seed: 1 }),
    promises: [
      {
        name: "the board lies flat on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the board spans its length",
        read: { type: "extent", along: "z" },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the rail handle's aperture is the board's thickness",
        read: { type: "size", site: "rail", of: "aperture" },
        equals: { read: { type: "dimension", id: "thickness" } },
        within: 1e-9,
      },
      ...([
        ["frontStance", "z", -SPORT_INPUTS.surfboard.frontFoot],
        ["rearStance", "z", SPORT_INPUTS.surfboard.rearFoot],
        ["leftPush", "z", -SPORT_INPUTS.surfboard.palmAhead],
        ["rightPush", "z", -SPORT_INPUTS.surfboard.palmAhead],
        ["leftPush", "x", -SPORT_INPUTS.surfboard.palmSpacing / 2],
        ["rightPush", "x", SPORT_INPUTS.surfboard.palmSpacing / 2],
        ["prone", "z", SPORT_INPUTS.surfboard.proneBehind],
      ] as const).map(([site, along, equals]) => ({
        name: `${site} stands where the author puts it along ${along}`,
        read: { type: "distance", from: { at: {} }, to: { site }, along } as const,
        equals,
        within: 1e-9,
      })),
      ...([
        ["leftRail", -0.5],
        ["rightRail", 0.5],
      ] as const).map(([site, times]) => ({
        name: `${site} lies on the side of its palm`,
        read: { type: "distance", from: { at: {} }, to: { site }, along: "x" } as const,
        equals: { read: { type: "dimension", id: "width" } as const, times },
        within: 1e-9,
      })),
    ],
  },
  "gliding-surfboard-without-a-rider": {
    create: () => AutoMovieArchetypeSurfboard.part({ model: "6'0", massKg: 3 }),
    promises: [
      {
        name: "the deck is the board's level half",
        read: { type: "size", site: "top", of: "depth" },
        equals: { read: { type: "dimension", id: "length" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the nose bends up from the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["nose"], align: { y: "max" } },
          along: "y",
        },
        equals: 0.07 * 1.8288 + 0.35 * 0.06096,
        within: 1e-9,
      },
    ],
  },
  "gliding-surfboard-own-sizes-with-fins": {
    create: () => ownSurfboard(),
    promises: [
      MASS_PROMISE,
      spanPromise("z", "length"),
      spanPromise("x", "width", ["board"]),
      ...placedAt("rearStance", { x: 0, y: 0.07, z: 0.6 }),
      partReaches("nose", "y", "min", 0),
      partReaches("nose", "y", "max", 0.16),
      partReaches("tail", "z", "max", 1.2),
      partReaches("tail", "y", "max", 0.08),
      // Two fins stand a foot before the tail, one near its end.
      {
        name: "the side fins stand their spacing apart",
        read: {
          type: "distance",
          from: { parts: ["fin-left"] },
          to: { parts: ["fin-right"] },
          along: "x",
        },
        equals: 0.3,
        within: 1e-9,
      },
      partReaches("fin-left", "z", "min", 1.2 - 0.3 - 0.1),
      partReaches("fin-middle", "z", "min", 1.2 - 0.12 - 0.1),
      {
        name: "a fin reaches its height and its tab",
        read: { type: "extent", parts: ["fin-middle"], along: "y" },
        equals: 0.13,
        within: 1e-9,
      },
    ],
  },
  "gliding-surfboard-nose-that-dips": {
    create: () => ownSurfboard({ noseRise: 0.15 }),
    promises: [MASS_PROMISE],
  },
  ...faultyCases(ownSurfboard, {
    "gliding-surfboard-foot-off-the-level-deck": [
      { rearFoot: 0.71 },
      "over the edge of a face of",
    ],
    "gliding-surfboard-palms-that-meet": [
      { palmSpacing: 0.09 },
      "The palms lie side by side.",
    ],
    "gliding-surfboard-palms-over-the-rails": [
      { palmSpacing: 0.46 },
      "over the edge of a face of",
    ],
    "gliding-surfboard-deck-into-the-nose": [
      { deckLength: 1.82 },
      "The level deck ends before the nose and tail are measured.",
    ],
    "gliding-surfboard-sharp-in-the-middle": [
      { railRound: 0.036 },
      "A rail is rounded within half the thickness.",
    ],
    "gliding-surfboard-fin-size-without-fins": [
      { fins: "none" },
      OTHER_KIND_REASON,
    ],
    "gliding-surfboard-maker-with-a-length": [
      { model: "6'2" },
      "Value differs from the one of 6'2",
    ],
  }),
  "gliding-surfboard-one-palm-distance": {
    create: () => AutoMovieArchetypeSurfboard.part({ model: "6'0", massKg: 3, palmAhead: 0.3 }),
    faults: true,
  },
  "gliding-surfboard-foot-past-the-nose": {
    create: () => AutoMovieArchetypeSurfboard.part({ model: "6'0", massKg: 3, frontFoot: 0.8 }),
    faults: true,
  },
  "gliding-snowboard": {
    create: () => asPartCase("case", AutoMovieArchetypeSnowboard.part({ ...SPORT_INPUTS.snowboard, massKg: SPORT_INPUTS.snowboard.mass }), { seed: 1 }),
    promises: [
      {
        name: "the board is the read 1.54 m long, tip to tail",
        read: { type: "extent", along: "z" },
        equals: SNOWBOARD_REFERENCE.length,
        within: 1e-12,
      },
      {
        name: "the base rests on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      partReaches("front-highback", "x", "min", -0.125),
    ],
  },
  "gliding-snowboard-goofy": {
    create: () => snowboard(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("z", "length", ["deck"]),
      spanPromise("x", "hip", ["deck"]),
      {
        name: "the bindings stand the author's 46 cm apart",
        read: {
          type: "distance",
          from: { site: "frontBinding" },
          to: { site: "rearBinding" },
          along: "z",
        },
        equals: 0.46,
        within: 1e-9,
      },
      partReaches("front-highback", "x", "max", 0.115),
      partReaches("rear-highback", "x", "max", 0.115),
      {
        name: "the closed strap arches over the instep",
        read: { type: "extent", parts: ["front-strap"], along: "y" },
        equals: { read: { type: "dimension", id: "instep" } },
        within: 1e-9,
      },
    ],
  },
  "gliding-snowboard-strap-open": {
    create: () => snowboard(),
    state: travelEndState("frontStrap"),
    promises: [
      travelPromise("frontStrap"),
      {
        name: "the open strap leaves the whole pad free",
        read: {
          type: "distance",
          from: { site: "frontBinding" },
          to: { parts: ["front-strap"], align: { z: "min" } },
          along: "z",
        },
        equals: 0.06,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(snowboard, {
    "gliding-snowboard-bindings-on-the-ends": [
      { stance: 0.9 },
      "Both bindings stand between the turned-up ends.",
    ],
    "gliding-snowboard-bindings-in-one-place": [
      { stance: 0.1 },
      "frontBinding enters",
    ],
    "gliding-snowboard-strap-too-thick-for-a-boot": [
      { strapThickness: 0.065 },
      "A boot fits under the strap.",
    ],
    "gliding-snowboard-strap-in-the-highback": [
      { strapWidth: 0.22 },
      "front-strap enters",
    ],
  }),
};
