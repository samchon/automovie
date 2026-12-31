import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { BOWLING_PIN_FIGURES } from "../../internal/ball-equipment/BOWLING_PIN_FIGURES";
import { AutoMovieArchetypeBall } from "../../templates/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeBowlingPin } from "../../templates/sport/equipment/AutoMovieArchetypeBowlingPin";
import { AutoMovieArchetypeWaterPoloBall } from "../../templates/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { ballSpecimenCases } from "./internal/ballSpecimenCases";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";
import { asPartCase } from "./internal/asPartCase";

/** One inch, metres. */
const INCH: number = AutoMovieArchetypeUnits.INCH;

/** An author's own small pin for a children's lane. */
const ownPin = (changes: Partial<AutoMovieArchetypeBowlingPin.IPartParams>) =>
  asPartCase("case", AutoMovieArchetypeBowlingPin.part({
    sizes: "specimen",
    height: 0.2,
    baseDiameter: 0.035,
    bellyDiameter: 0.065,
    bellyHeight: 0.065,
    neckDiameter: 0.028,
    neckHeight: 0.135,
    headDiameter: 0.036,
    massKg: 0.12,
    colors: { body: "#3b7dd8" },
    ...changes,
  }), { seed: 3 });

/** The balls, the pin and the puck the games strike. */
export const ballCases: Readonly<Record<string, IArchetypeCase>> = {
  ...ballSpecimenCases,
  "ball-bowling-pin": {
    create: () => asPartCase("case", AutoMovieArchetypeBowlingPin.part({}), { seed: 3 }),
    promises: [
      {
        name: "the pin stands 15 in tall on its base",
        read: { type: "extent", along: "y" },
        equals: 15 * INCH,
        within: 1e-12,
      },
      {
        name: "the belly is 4.766 in across",
        read: { type: "extent", along: "x" },
        equals: BOWLING_PIN_FIGURES.bellyDiameter,
        within: 1e-12,
      },
      {
        name: "the belly socket sits 4.5 in up, where the pin is widest",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "belly" },
          along: "y",
        },
        equals: BOWLING_PIN_FIGURES.bellyHeight,
        within: 1e-12,
      },
      MASS_PROMISE,
    ],
  },
  "ball-bowling-pin-specimen": {
    create: () => ownPin({}),
    promises: [
      spanPromise("y", "height"),
      spanPromise("x", "bellyDiameter"),
      spanPromise("x", "headDiameter", ["crown"]),
      ...placedAt("belly", { x: 0, y: 0.065, z: 0 }),
      partReaches("lower-band", "y", "max", 0.135),
      MASS_PROMISE,
      RESTING_PROMISE,
    ],
  },
  ...faultyCases(ownPin, {
    "ball-bowling-pin-listed-with-a-height": [
      { sizes: "published" },
      "Value differs from the one of published",
    ],
    "ball-bowling-pin-specimen-without-a-neck": [
      { neckDiameter: undefined },
      "The author's pin has a neck.",
    ],
    "ball-bowling-pin-neck-under-the-belly": [
      { neckHeight: 0.05 },
      "The neck lies above the belly.",
    ],
    "ball-bowling-pin-top-over-the-neck": [
      { headDiameter: 0.14 },
      "The round top begins above the neck.",
    ],
  }),
  "ball-basketball-without-mass": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({
      kind: "basketball",
      massKg: 0,
    }), { seed: 1 }),
    faults: ": 580 to 620 g",
  },
  "ball-dispatch-basketball": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "basketball" }), { seed: 1 }),
    promises: [
      {
        name: "the ball rests on the floor and tops at its diameter",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
      {
        name: "the hand grips the ball at its centre across its diameter",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "grip" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "diameter" }, times: 0.5 },
        within: 1e-9,
      },
      {
        name: "the grip closes on the ball's diameter",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "dimension", id: "diameter" } },
        within: 1e-9,
      },
    ],
  },
  "ball-oval": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBall.part(
        { kind: "rugby", length: 0.29, diameter: 0.19 }), { seed: 1 }),
    promises: [
      {
        name: "the ball lies on the ground",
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
        name: "the ball is centred along X",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { x: "center" } },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the hand holds the ball round its middle",
        read: {
          type: "distance",
          from: { parts: null, align: { x: "center", y: "center", z: "center" } },
          to: { site: "grip" },
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the top contact is the ball's height up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "extent", along: "y" } },
        within: 1e-12,
      },
      {
        name: "the top contact is over the ball's middle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  ...Object.fromEntries(
    (["rugby", "americanFootball"] as const).map((kind): [string, IArchetypeCase] => [
      `ball-oval-${kind}`,
      {
        create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind }), { seed: 1 }),
        promises: [
          spanPromise("x", "length"),
          spanPromise("y", "diameter"),
          spanPromise("z", "diameter"),
          MASS_PROMISE,
        ],
      },
    ]),
  ),
  "ball-puck": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "puck" }), { seed: 3 }),
    promises: [
      spanPromise("x", "diameter"),
      spanPromise("y", "length"),
      MASS_PROMISE,
      {
        name: "the puck lies flat on the ice",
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
        name: "the rim strikes at the puck's +Z edge",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "edge" },
          along: "z",
        },
        equals: { read: { type: "extent", along: "z" }, times: 0.5 },
        within: 1e-12,
      },
      {
        name: "the rim strikes half the thickness up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "edge" },
          along: "y",
        },
        equals: { read: { type: "extent", along: "y" }, times: 0.5 },
        within: 1e-12,
      },
      {
        name: "the rim spans the puck's whole thickness",
        read: { type: "size", site: "edge", of: "depth" },
        equals: { read: { type: "extent", along: "y" } },
        within: 1e-12,
      },
    ],
  },
  "ball-spherical": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "football" }), { seed: 2 }),
    promises: [
      {
        name: "the ball rests on the ground",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  },
  "ball-water-polo": {
    create: () => asPartCase("case", AutoMovieArchetypeWaterPoloBall.part({ }), { seed: 2 }),
    promises: [
      spanPromise("x", "diameter"),
      MASS_PROMISE,
      {
        name: "the ball floats centred on the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: null, align: { y: "center" } },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the hand holds the ball round its centre",
        read: { type: "distance", from: { at: {} }, to: { site: "grip" } },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the grip closes on the ball's diameter",
        read: { type: "size", site: "grip", of: "aperture" },
        equals: { read: { type: "extent", along: "x" } },
        within: 1e-12,
      },
      {
        name: "the top contact is a radius up",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "extent", along: "y" }, times: 0.5 },
        within: 1e-12,
      },
    ],
  },
};
