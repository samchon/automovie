import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";

type Sizes = Partial<Record<AutoMovieArchetypeDrinkware.Dimension, number>>;

const location = {
  file: "src/executable/cases/drinkwareCases.ts",
  line: 14,
  column: 18,
} as const;

/** A tall tapered mug of an author's own sizes, empty. */
const mug = (change: Sizes = {}) =>
  AutoMovieArchetypeDrinkware.create({
    location,
    kind: "mug",
    height: 0.11,
    diameter: 0.08,
    floorDiameter: 0.066,
    wall: 0.005,
    handleLoop: 0.06,
    handleOpening: 0.035,
    handleDiameter: 0.014,
    mass: 0.4,
    ...change,
  });

/** A large wine glass of an author's own sizes, empty. */
const wineGlass = (change: Sizes = {}) =>
  AutoMovieArchetypeDrinkware.create({
    location,
    kind: "wineGlass",
    height: 0.22,
    diameter: 0.09,
    rimDiameter: 0.065,
    floorDiameter: 0.024,
    belly: 0.45,
    stemLength: 0.09,
    stemDiameter: 0.008,
    baseDiameter: 0.075,
    wall: 0.0015,
    mass: 0.16,
    ...change,
  });

/** A sloping beer bottle of an author's own sizes, empty. */
const beerBottle = (change: Sizes = {}) =>
  AutoMovieArchetypeDrinkware.create({
    location,
    kind: "beerBottle",
    model: "specimen",
    height: 0.27,
    diameter: 0.075,
    neckDiameter: 0.03,
    neckHeight: 0.08,
    belly: 0.6,
    wall: 0.003,
    mass: 0.35,
    ...change,
  });

/** A vessel no kind names: a glass beer mug. */
const stein = (
  change: Partial<Omit<AutoMovieArchetypeDrinkware.IFormedParams, "location">>,
) =>
  AutoMovieArchetypeDrinkware.create({
    location: { file: "src/executable/cases/drinkwareCases.ts", line: 70, column: 1 },
    form: {
      ...AutoMovieArchetypeDrinkware.FORMS.glass,
      name: "beer mug",
      handle: true,
    },
    height: 0.15,
    diameter: 0.085,
    wall: 0.004,
    handleLoop: 0.08,
    handleOpening: 0.03,
    handleDiameter: 0.014,
    fullContents: 0.5,
    fill: 1,
    mass: 0.6,
    ...change,
  });

const weighs = (mass: number): IArchetypePromise => ({
  name: `vessel and drink weigh ${mass} kg together`,
  read: { type: "mass" },
  equals: mass,
});

const measures = (
  site: string,
  of: "length" | "aperture",
  size: number,
): IArchetypePromise => ({
  name: `the ${site} grip's ${of} is ${size}`,
  read: { type: "size", site, of },
  equals: size,
});

/** Nothing stands between two points. */
const clear = (
  name: string,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
): IArchetypePromise => ({
  name,
  read: { type: "crossings", from: { at: from }, to: { at: to } },
  equals: 0,
});

/** A kind as the family gives it, with nothing stated but what it must be told. */
const reference = (
  params: Omit<AutoMovieArchetypeDrinkware.IParams, "location">,
): IArchetypeCase => ({
  create: () =>
    AutoMovieArchetypeDrinkware.create({
      ...params,
      location,
    } as AutoMovieArchetypeDrinkware.IParams),
  promises: [RESTING_PROMISE, MASS_PROMISE, spanPromise("y", "height")],
});

/**
 * Every kind of drinking vessel at its reference and at an author's own sizes,
 * and the shapes no vessel has.
 */
export const drinkwareCases: Readonly<Record<string, IArchetypeCase>> = {
  "drinkware-mug-reference": reference({ kind: "mug", mass: 0.31 }),
  "drinkware-cup-reference": reference({ kind: "cup" }),
  "drinkware-glass-reference": reference({ kind: "glass", mass: 0.23 }),
  "drinkware-wine-glass-reference": reference({ kind: "wineGlass", mass: 0.19 }),
  "drinkware-beer-bottle-reference": reference({
    kind: "beerBottle",
    model: "berlinSE330",
  }),
  "drinkware-water-bottle-reference": reference({
    kind: "waterBottle",
    mass: 0.0225,
  }),
  "drinkware-wine-bottle-reference": reference({
    kind: "wineBottle",
    mass: 0.5,
  }),
  "drinkware-mug-tapered-with-tea": {
    create: () => mug({ fullContents: 0.35, fill: 0.6 }),
    promises: [
      RESTING_PROMISE,
      weighs(0.4 + 0.35 * 0.6),
      partReaches("body", "y", "max", 0.11),
      // 0.6 of a full charge, which stands at 0.8 of the inside.
      partReaches("drink", "y", "max", 0.005 + 0.6 * 0.8 * 0.105),
      ...placedAt("lip", { x: 0, y: 0.11, z: 0.04 }),
      ...placedAt("grip", { x: 0.04 + 0.035 + 0.007, y: 0.055, z: 0 }),
      measures("grip", "length", 0.06),
      measures("grip", "aperture", 0.014),
      clear(
        "a finger passes the handle's loop",
        { x: 0.0575, y: 0.055, z: -0.05 },
        { x: 0.0575, y: 0.055, z: 0.05 },
      ),
      clear(
        "the mug is open from above down to the tea",
        { x: 0, y: 0.13, z: 0 },
        { x: 0, y: 0.06, z: 0 },
      ),
    ],
  },
  "drinkware-cup-wide": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({
        location,
        kind: "cup",
        height: 0.07,
        diameter: 0.1,
        floorDiameter: 0.05,
        wall: 0.004,
        handleLoop: 0.036,
        handleOpening: 0.028,
        handleDiameter: 0.01,
        mass: 0.2,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("lip", { x: 0, y: 0.07, z: 0.05 }),
      ...placedAt("grip", { x: 0.05 + 0.028 + 0.005, y: 0.035, z: 0 }),
      // A cone from the floor to the rim would stand at 0.0327 there.
      clear(
        "the bowl is fuller than a cone",
        { x: 0, y: 0.035, z: 0 },
        { x: 0.038, y: 0.035, z: 0 },
      ),
    ],
  },
  "drinkware-glass-tapered": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({
        location,
        kind: "glass",
        height: 0.15,
        diameter: 0.08,
        floorDiameter: 0.055,
        wall: 0.002,
        mass: 0.25,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("lip", { x: 0, y: 0.15, z: 0.04 }),
      ...placedAt("body", { y: 0.002 + 0.5 * 0.148 }),
      measures("body", "aperture", 0.08),
    ],
  },
  "drinkware-wine-glass-large-with-wine": {
    create: () => wineGlass({ fullContents: 0.15, fill: 1 }),
    promises: [
      RESTING_PROMISE,
      weighs(0.16 + 0.15),
      ...placedAt("lip", { x: 0, y: 0.22, z: 0.0325 }),
      ...placedAt("stem", { x: 0, y: 0.0015 + 0.5 * 0.0885, z: 0 }),
      measures("stem", "length", 0.0885),
      measures("stem", "aperture", 0.008),
      // Full, the wine stands at 0.45 of the bowl.
      partReaches("drink", "y", "max", 0.09 + 0.0015 + 0.45 * 0.1285),
      partReaches("bottom", "y", "min", 0.09),
    ],
  },
  "drinkware-beer-bottle-sloping": {
    create: () => beerBottle(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("mouth", { x: 0, y: 0.27, z: 0 }),
      ...placedAt("neck", { x: 0, y: 0.23, z: 0 }),
      // The middle of the upright wall, which ends at 0.6 of the body.
      ...placedAt("body", { x: 0, y: 0.003 + 0.3 * 0.187, z: 0 }),
      measures("body", "length", 0.6 * 0.187),
      clear(
        "the bottle is full width below its shoulder",
        { x: 0, y: 0.1, z: 0 },
        { x: 0.033, y: 0.1, z: 0 },
      ),
    ],
  },
  "drinkware-water-bottle-half-full": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({
        location,
        kind: "waterBottle",
        height: 0.3,
        diameter: 0.08,
        neckDiameter: 0.04,
        neckHeight: 0.035,
        wall: 0.0005,
        mass: 0.03,
        fullContents: 1,
        fill: 0.5,
        level: 0.45,
      }),
    promises: [
      RESTING_PROMISE,
      weighs(0.53),
      partReaches("drink", "y", "max", 0.0005 + 0.45 * 0.2645),
      ...placedAt("mouth", { x: 0, y: 0.3, z: 0 }),
    ],
  },
  "drinkware-wine-bottle-sloping": {
    create: () =>
      AutoMovieArchetypeDrinkware.create({
        location,
        kind: "wineBottle",
        height: 0.29,
        diameter: 0.085,
        neckDiameter: 0.03,
        neckHeight: 0.07,
        belly: 0.5,
        wall: 0.0045,
        mass: 0.75,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      ...placedAt("mouth", { x: 0, y: 0.29, z: 0 }),
      measures("body", "length", 0.5 * 0.2155),
      measures("neck", "aperture", 0.03),
    ],
  },
  "drinkware-by-its-parts": {
    create: () => stein({}),
    promises: [
      weighs(0.6 + 0.5),
      measures("grip", "length", 0.08),
      measures("grip", "aperture", 0.014),
      measures("body", "aperture", 0.085),
    ],
  },
  "drinkware-by-its-parts-on-a-stem": {
    create: () =>
      stein({
        form: {
          ...AutoMovieArchetypeDrinkware.FORMS.wineGlass,
          name: "toasting goblet",
          handle: true,
        },
        rimDiameter: 0.06,
        floorDiameter: 0.03,
        belly: 0.5,
        stemLength: 0.05,
        stemDiameter: 0.01,
        baseDiameter: 0.07,
      }),
    promises: [
      {
        name: "the loop is level with the middle of the bowl over its stem",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: 0.05 + (0.15 - 0.05) / 2,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases(stein, {
    "drinkware-by-its-parts-with-a-neck": [
      { neckHeight: 0.03 },
      OTHER_KIND_REASON,
    ],
  }),
  ...faultyCases(mug, {
    "drinkware-mug-rim-past-body": [
      { rimDiameter: 0.1 },
      "A vessel is nowhere wider than its diameter, its rim too.",
    ],
    "drinkware-mug-floor-past-body": [
      { floorDiameter: 0.09 },
      "A vessel is nowhere wider than its diameter, its floor too.",
    ],
    "drinkware-mug-all-wall": [
      { wall: 0.034 },
      "Vessel walls must fit inside the floor's diameter.",
    ],
    "drinkware-mug-loop-in-the-table": [{ handleLoop: 0.085 }, "handle reaches"],
    "drinkware-mug-level-without-drink": [{ level: 0.5 }, OTHER_KIND_REASON],
    "drinkware-mug-drink-above-rim": [
      { fullContents: 0.35, fill: 1, level: 1.2 },
      "The drink stands inside the body.",
    ],
    "drinkware-mug-with-a-stem": [{ stemLength: 0.05 }, OTHER_KIND_REASON],
  }),
  ...faultyCases(wineGlass, {
    "drinkware-wine-glass-foot-within-stem": [
      { baseDiameter: 0.006 },
      "The foot is wider than its stem.",
    ],
    "drinkware-wine-glass-stem-past-bowl": [
      { stemDiameter: 0.03 },
      "The bowl's floor covers its stem.",
    ],
    "drinkware-wine-glass-all-stem": [
      { stemLength: 0.219 },
      "Wine glass stem and bowl floor must fit inside the total height.",
    ],
  }),
  ...faultyCases(beerBottle, {
    "drinkware-beer-bottle-without-shoulder": [
      { belly: 1 },
      "The body is widest between its floor and its upper end.",
    ],
    "drinkware-beer-bottle-neck-past-body": [
      { neckDiameter: 0.08 },
      "A bottle's shoulder closes to its neck.",
    ],
    "drinkware-beer-bottle-closed-neck": [
      { neckDiameter: 0.005 },
      "Bottle neck walls must fit inside the neck diameter.",
    ],
  }),
};
