import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { CARE_INPUTS } from "./internal/CARE_INPUTS";
import { INSTRUMENT_INPUTS } from "./internal/INSTRUMENT_INPUTS";
import { PROJECTILE_INPUTS } from "./internal/PROJECTILE_INPUTS";
import { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { AutoMovieArchetypeChoppingBlock } from "../../models/props/equipment/AutoMovieArchetypeChoppingBlock";
import { AutoMovieArchetypeCigarette } from "../../models/props/equipment/AutoMovieArchetypeCigarette";
import { AutoMovieArchetypeFireExtinguisher } from "../../models/props/equipment/AutoMovieArchetypeFireExtinguisher";
import { AutoMovieArchetypeToothbrush } from "../../models/props/equipment/AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { AutoMovieArchetypeLighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { AutoMovieArchetypeScissors } from "../../models/props/tool/AutoMovieArchetypeScissors";
import { AutoMovieArchetypeStageBallProp } from "../../models/weapons/AutoMovieArchetypeStageBallProp";
import { AutoMovieArchetypeStageCartridgeProp } from "../../models/weapons/AutoMovieArchetypeStageCartridgeProp";
import { AutoMovieArchetypeStageCasing } from "../../models/weapons/AutoMovieArchetypeStageCasing";
import { AutoMovieArchetypeStageGrenadeProp } from "../../models/weapons/AutoMovieArchetypeStageGrenadeProp";
import { AutoMovieArchetypeStageRoundProp } from "../../models/weapons/AutoMovieArchetypeStageRoundProp";
import { AutoMovieArchetypeStageStoneProp } from "../../models/weapons/AutoMovieArchetypeStageStoneProp";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { faultyCases } from "./internal/faultyCases";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** A casing by its author's own measures. */
const CASING = {
  model: "specimen",
  length: 0.045,
  diameter: 0.0095,
  base: 0.0094,
  shoulder: 0.009,
  neck: 0.0064,
  neckLength: 0.006,
  shoulderLength: 0.003,
  lip: 0.001,
  groove: 0.0082,
  grooveLength: 0.0008,
  head: 0.004,
  wall: 0.00035,
  mass: 0.006,
} as const satisfies Partial<AutoMovieArchetypeStageCasing.IParams>;

/** That casing with changes laid over its measures. */
function casingOf(
  change: Partial<AutoMovieArchetypeStageCasing.IParams>,
): ReturnType<typeof AutoMovieArchetypeStageCasing.create> {
  return AutoMovieArchetypeStageCasing.create({
    location: { file: "src/executable/cases/pocketCases.ts", line: 60, column: 10 },
    ...CASING,
    ...change,
  });
}

/** A 10 lb unit under a larger head of an author's own sizes. */
function ownHead(head: Partial<AutoMovieArchetypeFireExtinguisher.IHead>) {
  return AutoMovieArchetypeFireExtinguisher.create({
    location: { file: "src/executable/cases/pocketCases.ts", line: 28, column: 10 },
    kind: "lb10",
    head: {
      headHeight: 0.1,
      valveHeight: 0.05,
      barWidth: 0.03,
      leverGap: 0.018,
      pinDiameter: 0.008,
      pinReach: 0.028,
      pinPull: 0.05,
      ringDiameter: 0.03,
      ringWire: 0.004,
      hornDiameter: 0.024,
      hornHeight: 0.034,
      ...head,
    },
  });
}

/** Tailor's shears of an author's own sizes. */
function ownScissors(change: Partial<AutoMovieArchetypeScissors.ISize>) {
  return AutoMovieArchetypeScissors.create({
    location: { file: "src/executable/cases/pocketCases.ts", line: 28, column: 10 },
    fixed: {
      length: 0.26,
      blade: 0.14,
      bladeWidth: 0.022,
      thickness: 0.003,
      overlap: 0.006,
      ring: 0.03,
      bow: 0.006,
      opening: 60,
      mass: 0.21,
      ...change,
    },
  });
}

/** The model's lowest point is on the surface it is placed on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** Some parts span one of the model's dimensions along one axis. */
function spans(
  along: "x" | "y" | "z",
  dimension: string,
  parts?: readonly string[],
  times: number = 1,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along, ...(parts ? { parts } : {}) },
    equals: { read: { type: "dimension", id: dimension }, times },
    within: 1e-9,
  };
}

/** A site stands a share of one dimension along an axis from the origin. */
function placed(
  site: string,
  along: "z",
  dimension: string,
  times: number = 1,
): IArchetypePromise {
  return {
    name: `the ${site} is at its place along the ${dimension}`,
    read: { type: "distance", from: { at: {} }, to: { site }, along },
    equals: { read: { type: "dimension", id: dimension }, times },
    within: 1e-9,
  };
}

/** A brush whose author chose its bristles. */
function ownToothbrush(change: Partial<AutoMovieArchetypeToothbrush.IParams>) {
  return AutoMovieArchetypeToothbrush.create({
    location: { file: "src/executable/cases/pocketCases.ts", line: 72, column: 10 },
    ...CARE_INPUTS.toothbrush,
    length: 0.16,
    width: 0.013,
    bristleHeight: 0.012,
    tuftGap: 0.0015,
    ...change,
  });
}

/** A brass table lighter of an author's sizes. */
function ownLighter(change: Partial<AutoMovieArchetypeLighter.IParams>) {
  return AutoMovieArchetypeLighter.create({
    location: { file: "src/executable/cases/pocketCases.ts", line: 72, column: 10 },
    model: "specimen",
    length: 0.09,
    width: 0.036,
    diameter: 0.02,
    mass: 0.06,
    buttonTravel: 0.004,
    flameHeight: 0.02,
    ...change,
  });
}

/** A long pair whose author states every size. */
function ownChopsticks(change: Partial<AutoMovieArchetypeChopsticks.IParams>) {
  return AutoMovieArchetypeChopsticks.create({
    location: { file: "src/executable/cases/pocketCases.ts", line: 70, column: 10 },
    fixed: { length: 0.27, diameter: 0.008, hold: 0.1, gripLength: 0.05, spread: 20, mass: 0.03 },
    ...change,
  });
}

/** The facts that make each small hand-held thing right. */
export const pocketCases: Readonly<Record<string, IArchetypeCase>> = {
  "pocket-chopsticks": {
    create: () =>
      AutoMovieArchetypeChopsticks.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 67,
          column: 7,
        },
      }),
    promises: [
      spans("z", "length", ["lower"]),
      placed("grip", "z", "length", 1 / 3),
    ],
  },
  "pocket-chopsticks-of-an-own-size": {
    create: () => ownChopsticks({}),
    promises: [
      spans("z", "length", ["lower"]),
      spans("y", "diameter", ["lower"]),
      placed("grip", "z", "hold"),
      {
        name: "the pinch opens by the stated spread",
        read: { type: "size", site: "pinch", of: "travel" },
        equals: { read: { type: "dimension", id: "spread" } },
      },
    ],
  },
  "pocket-chopstick-alone": {
    create: () =>
      AutoMovieArchetypeChopsticks.create({
        location: { file: "src/executable/cases/pocketCases.ts", line: 116, column: 7 },
        kind: "single",
      }),
    promises: [
      RESTING,
      spans("z", "length"),
      spans("x", "diameter"),
      placed("grip", "z", "hold"),
      {
        name: "one stick weighs half the pair",
        read: { type: "mass" },
        equals: 0.01,
      },
    ],
  },
  ...faultyCases(ownChopsticks, {
    "pocket-chopsticks-held-at-the-tips-faulty": [
      { fixed: { hold: 0.22 } },
      "The hold ends before the tips.",
    ],
    "pocket-chopsticks-held-off-the-end-faulty": [
      { fixed: { hold: 0.02 } },
      "The hold begins on the stick.",
    ],
    "pocket-chopstick-alone-with-a-spread-faulty": [
      { kind: "single", fixed: { spread: 12 } },
      OTHER_KIND_REASON,
    ],
  }),
  "pocket-chopping-block": {
    create: () =>
      AutoMovieArchetypeChoppingBlock.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 80,
          column: 7,
        },
        ...ACCESSORY_INPUTS.choppingBlock,
      }),
    promises: [
      RESTING,
      spans("y", "height"),
      spans("x", "radius", undefined, 2),
    ],
  },
  "pocket-fire-extinguisher": {
    create: () =>
      AutoMovieArchetypeFireExtinguisher.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 95,
          column: 7,
        },
      }),
    promises: [
      RESTING,
      spans("x", "diameter", ["cylinder"]),
      {
        name: "the head ends at the extinguisher's height",
        read: { type: "extent", along: "y" },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
    ],
  },
  "pocket-fire-extinguisher-20-lb": {
    create: () =>
      AutoMovieArchetypeFireExtinguisher.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 120,
          column: 7,
        },
        kind: "lb20",
      }),
    promises: [
      RESTING,
      spans("x", "diameter", ["cylinder"]),
      spans("y", "height"),
    ],
  },
  "pocket-fire-extinguisher-with-its-pin-out": {
    create: () => ownHead({}),
    state: travelEndState("pin"),
    promises: [
      RESTING,
      spans("y", "height"),
      travelPromise("pin"),
      {
        name: "the ring is as wide as stated over its wire",
        read: { type: "size", site: "ring", of: "aperture" },
        equals: 0.034,
        within: 1e-9,
      },
      {
        name: "the head stands its stated height over the shoulder",
        read: {
          type: "distance",
          from: { parts: ["cylinder"], align: { y: "max" } },
          to: { parts: null, align: { y: "max" } },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "headHeight" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownHead, {
    "pocket-fire-extinguisher-with-a-pin-thicker-than-its-gap": [
      { pinDiameter: 0.02 },
      "The safety pin lies between handle and lever.",
    ],
    "pocket-fire-extinguisher-with-a-horn-over-its-valve": [
      { hornHeight: 0.06 },
      "The horn leaves the valve.",
    ],
    "pocket-fire-extinguisher-with-a-lever-over-its-cheeks": [
      { headHeight: 0.08 },
      "The lever hinges between the cheeks.",
    ],
    "pocket-fire-extinguisher-with-a-pin-inside-its-cheeks": [
      { pinReach: 0.02 },
      "The pin passes through both cheeks.",
    ],
  }),
  "pocket-lighter": {
    create: () =>
      AutoMovieArchetypeLighter.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 115,
          column: 7,
        },
        model: "J26",
      }),
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "width", ["body"]),
      spans("z", "diameter", ["body"]),
    ],
  },
  "pocket-lighter-of-an-own-size-pressed": {
    create: () => ownLighter({}),
    state: { valve: 0.004 },
    promises: [
      RESTING,
      spans("y", "length"),
      spans("x", "width", ["body"]),
      spans("z", "diameter", ["body"]),
      {
        name: "the gas button sinks as far as it is pressed",
        read: {
          type: "distance",
          from: { parts: ["body"], align: { y: "max" } },
          to: { site: "valvePad" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "buttonHeight" }, plus: -0.004 },
        within: 1e-9,
      },
      {
        name: "the thumb finds the button clear of the wheel",
        read: { type: "gap", from: ["valve"], to: ["wheel"] },
        least: 0.0001,
      },
      {
        name: "the flame stands its height over the lighter",
        read: {
          type: "distance",
          from: { parts: ["wheel"], align: { y: "max" } },
          to: { site: "flame" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "flameHeight" } },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(ownLighter, {
    "pocket-lighter-with-a-sunk-button-faulty": [
      { buttonTravel: 0.02 },
      "Value outside The button sinks no further than it stands out",
    ],
    "pocket-lighter-with-a-wide-wheel-faulty": [
      { wheelWidth: 0.05 },
      "Value outside The wheel lies within the case's width",
    ],
  }),
  "pocket-cigarette-held-at-its-middle": {
    create: () =>
      AutoMovieArchetypeCigarette.create({
        location: { file: "src/executable/cases/pocketCases.ts", line: 270, column: 7 },
        length: 0.1,
        diameter: 0.006,
        filter: 0.03,
        mass: 0.0008,
        pinch: 0.5,
      }),
    promises: [
      RESTING,
      spans("z", "length"),
      spans("x", "diameter"),
      {
        name: "the fingers hold the middle of the paper",
        read: { type: "distance", from: { at: {} }, to: { site: "grip" }, along: "z" },
        equals: 0.065,
        within: 1e-9,
      },
    ],
  },
  "pocket-cigarette-held-beyond-its-paper-faulty": {
    create: () =>
      AutoMovieArchetypeCigarette.create({
        location: { file: "src/executable/cases/pocketCases.ts", line: 292, column: 7 },
        ...ACCESSORY_INPUTS.smoking.cigarette,
        pinch: 1.2,
      }),
    faults: "Value outside The fingers hold the paper",
  },
  "pocket-cigarette": {
    create: () =>
      AutoMovieArchetypeCigarette.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 130,
          column: 7,
        },
        ...ACCESSORY_INPUTS.smoking.cigarette,
      }),
    promises: [
      RESTING,
      spans("z", "length"),
      spans("x", "diameter"),
      spans("z", "filter", ["filter"]),
    ],
  },
  "pocket-toothbrush": {
    create: () => AutoMovieArchetypeToothbrush.create({ location: { file: "src/executable/cases/pocketCases.ts", line: 117, column: 19 }, ...CARE_INPUTS.toothbrush }, 1),
    promises: [RESTING, spans("z", "length"), spans("x", "width")],
  },
  "pocket-toothbrush-with-long-bristles": {
    create: () => ownToothbrush({}),
    promises: [
      RESTING,
      spans("z", "length"),
      spans("y", "bristleHeight", ["tuftMiddle-0"]),
      {
        name: "water runs between two tufts of a row",
        each: "tuftMiddle-",
        read: { type: "gap", from: ["$"], to: ["$next"] },
        least: { read: { type: "dimension", id: "tuftGap" }, plus: -1e-6 },
      },
      {
        name: "the rows stand apart",
        read: { type: "gap", from: ["tuftMiddle-0"], to: ["tuftLeft-0"] },
        least: 0.0005,
      },
    ],
  },
  ...faultyCases(ownToothbrush, {
    "pocket-toothbrush-without-a-head-plate-faulty": [
      { bristleHeight: 0.02 },
      "Value outside The bristles stand on a head plate.",
    ],
  }),
  "pocket-bugle": {
    create: () =>
      AutoMovieArchetypeBugle.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 122,
          column: 7,
        },
        ...INSTRUMENT_INPUTS.bugle,
      }),
    // It lies on its side on the bell's rim.
    promises: [RESTING, spans("y", "bell")],
  },
  "pocket-stage-ball": {
    create: () =>
      AutoMovieArchetypeStageBallProp.create(
        {
          location: {
            file: "src/executable/cases/pocketCases.ts",
            line: 129,
            column: 7,
          },
          ...PROJECTILE_INPUTS.ball,
        },
        1,
      ),
    promises: [
      RESTING,
      spans("x", "diameter"),
      {
        name: "the body grip sits at the ball's centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "body" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "pocket-stage-cartridge": {
    create: () =>
      AutoMovieArchetypeStageCartridgeProp.create(
        {
          location: {
            file: "src/executable/cases/pocketCases.ts",
            line: 158,
            column: 7,
          },
          ...PROJECTILE_INPUTS.cartridge,
        },
        1,
      ),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the grip pinches the cartridge at mid-height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the powder end stands at the cartridge's length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "end" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
    ],
  },
  "pocket-stage-casing": {
    create: () =>
      AutoMovieArchetypeStageCasing.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 205,
          column: 7,
        },
      }),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the mouth opens at the casing's length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "mouth" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" } },
        within: 1e-9,
      },
      {
        name: "the mouth faces up",
        read: { type: "angle", from: { site: "mouth", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the mouth is open down to the solid head",
        read: {
          type: "crossings",
          from: { site: "mouth", offset: { y: 0.01 } },
          to: { site: "mouth", offset: { y: -0.0573 } },
        },
        equals: 0,
      },
    ],
  },
  "pocket-stage-casing-specimen": {
    create: () => casingOf({}),
    promises: [
      RESTING,
      spans("y", "length"),
      {
        name: "the shoulder begins as wide as its author measured it",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["neck"], align: { x: "max" } },
          along: "x",
        },
        equals: CASING.shoulder / 2,
        within: 1e-9,
      },
      {
        name: "the grip takes the body from the rim to the shoulder",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals:
          (CASING.lip + CASING.length - CASING.neckLength - CASING.shoulderLength) / 2,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(casingOf, {
    "pocket-stage-casing-without-a-neck": [
      { neck: undefined },
      "The author's casing has a neck.",
    ],
    "pocket-stage-casing-with-a-closed-neck": [
      { wall: 0.005 },
      "The neck is open.",
    ],
    "pocket-stage-casing-with-a-groove-past-its-head": [
      { grooveLength: 0.004 },
      "The solid head holds the rim and the groove.",
    ],
    "pocket-stage-casing-shorter-than-its-ends": [
      { length: 0.012 },
      "The body reaches from the head to the shoulder.",
    ],
  }),
  "pocket-stage-grenade": {
    create: () =>
      AutoMovieArchetypeStageGrenadeProp.create(
        {
          location: {
            file: "src/executable/cases/pocketCases.ts",
            line: 221,
            column: 7,
          },
          ...PROJECTILE_INPUTS.grenade,
        },
        1,
      ),
    promises: [
      RESTING,
      spans("x", "diameter"),
      spans("y", "length"),
      {
        name: "the body grip sits on the body's centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "body" },
          along: "y",
        },
        least: 0.001,
        most: { read: { type: "dimension", id: "length" } },
      },
    ],
  },
  "pocket-stage-round": {
    create: () =>
      AutoMovieArchetypeStageRoundProp.create(
        {
          location: {
            file: "src/executable/cases/pocketCases.ts",
            line: 251,
            column: 7,
          },
          ...PROJECTILE_INPUTS.roundShot,
        },
        1,
      ),
    promises: [
      RESTING,
      spans("x", "diameter"),
      {
        name: "the two-hand body grip sits at the shot's centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "body" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "pocket-stage-stone": {
    create: () =>
      AutoMovieArchetypeStageStoneProp.create(
        {
          location: {
            file: "src/executable/cases/pocketCases.ts",
            line: 280,
            column: 7,
          },
          ...PROJECTILE_INPUTS.stone,
        },
        1,
      ),
    promises: [
      RESTING,
      spans("x", "diameter"),
      {
        name: "the one-hand body grip sits at the stone's centre",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "body" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
        within: 1e-9,
      },
    ],
  },
  "pocket-scissors": {
    create: () =>
      AutoMovieArchetypeScissors.create({
        location: {
          file: "src/executable/cases/pocketCases.ts",
          line: 354,
          column: 7,
        },
      }),
    promises: [
      spans("z", "length"),
      placed("tip", "z", "blade"),
      {
        name: "the shut edge lies half the overlap beyond the middle",
        read: { type: "distance", from: { at: {} }, to: { site: "cut" }, along: "x" },
        equals: { read: { type: "dimension", id: "overlap" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "a ring is open to its bore",
        read: { type: "size", site: "fingerRing", of: "aperture" },
        equals: { read: { type: "dimension", id: "ring" } },
        within: 1e-9,
      },
    ],
  },
  "pocket-scissors-of-a-tailor-wide-open": {
    create: () => ownScissors({}),
    state: travelEndState("pivot"),
    promises: [
      travelPromise("pivot"),
      placed("tip", "z", "blade"),
      {
        name: "the thumb's ring has turned away from the fingers'",
        read: {
          type: "distance",
          from: { site: "fingerRing" },
          to: { site: "thumbRing" },
          along: "x",
        },
        most: -0.1,
      },
    ],
  },
  ...faultyCases(ownScissors, {
    "pocket-scissors-with-rings-over-the-pivot": [
      { length: 0.18 },
      "The rings lie behind the pivot.",
    ],
    "pocket-scissors-with-blades-wider-than-long": [
      { blade: 0.02 },
      "The blades are longer than wide.",
    ],
    "pocket-scissors-passing-by-a-whole-blade": [
      { overlap: 0.022 },
      "The shut blades pass each other by less than their width.",
    ],
    "pocket-scissors-opening-half-round": [
      { opening: 180 },
      "The halves turn less than half round.",
    ],
    "pocket-scissors-without-a-bore": [{ ring: 0 }, "A finger goes through a ring."],
  }),
};
