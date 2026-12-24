import { AutoMovieArchetypePuck } from "../../models/sport/ball/AutoMovieArchetypePuck";
import { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { AutoMovieArchetypeOvalBall } from "../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { AutoMovieArchetypeWaterPoloBall } from "../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { ballSpecimenCases } from "./internal/ballSpecimenCases";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";

/** One inch, metres. */
const INCH: number = 0.0254;

/** One ounce, kilograms. */
const OUNCE: number = 0.028349523125;

/** An author's own small pin for a children's lane. */
const ownPin = (changes: Partial<AutoMovieArchetypeBowlingPin.ICreateParams>) =>
  AutoMovieArchetypeBowlingPin.create({
    location: { file: "src/executable/cases/ballCases.ts", line: 24, column: 3 },
    sizes: "specimen",
    height: 0.2,
    baseDiameter: 0.035,
    bellyDiameter: 0.065,
    bellyHeight: 0.065,
    neckDiameter: 0.028,
    neckHeight: 0.135,
    headDiameter: 0.036,
    mass: 0.12,
    color: "#3b7dd8",
    ...changes,
  });

/** The balls, the pin and the puck the games strike. */
export const ballCases: Readonly<Record<string, IArchetypeCase>> = {
  ...ballSpecimenCases,
  "ball-bowling-pin": {
    create: () => AutoMovieArchetypeBowlingPin.create({ location: { file: "src/executable/cases/ballCases.ts", line: 18, column: 57 } }, 3),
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
        equals: 4.766 * INCH,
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
        equals: 4.5 * INCH,
        within: 1e-12,
      },
      {
        name: "the pin weighs at least USBC's 3 lb 6 oz",
        read: { type: "mass" },
        least: 54 * OUNCE,
      },
      {
        name: "the pin weighs at most USBC's 3 lb 10 oz",
        read: { type: "mass" },
        most: 58 * OUNCE,
      },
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
  ...refusalCases(ownPin, {
    "ball-bowling-pin-listed-with-a-height": [
      { sizes: "published" },
      "A selected option fixes this measurement.",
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
    create: () => AutoMovieArchetypeSphericalBall.create({
      location: { file: "src/executable/cases/ballCases.ts", line: 57, column: 7 },
      kind: "basketball",
      grip: "two-hand",
      mass: 0,
    }, 1),
    refused: ": 580 to 620 g",
  },
  "ball-dispatch-basketball": {
    create: () => AutoMovieArchetypeBall.create({ location: { file: "src/executable/cases/ballCases.ts", line: 65, column: 51 }, grip: "two-hand", kind: "basketball" }, 1),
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
      AutoMovieArchetypeOvalBall.create(
        { location: { file: "src/executable/cases/ballCases.ts", line: 100, column: 11 }, grip: "two-hand", kind: "rugby", length: 0.29, diameter: 0.19 },
        1,
      ),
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
    (
      [
        // World Rugby Law 2: 280 to 300 mm long, 580 to 620 mm round its width.
        ["rugby", [0.28, 0.3], [0.58, 0.62]],
        // NFL: 11 to 11.25 in long, 21 to 21.25 in round its width.
        ["americanFootball", [11 * INCH, 11.25 * INCH], [21 * INCH, 21.25 * INCH]],
      ] as const
    ).flatMap(([kind, length, girth]) =>
      [1, 2, 3].map((seed): [string, IArchetypeCase] => [
        `ball-oval-${kind}-rule-${seed}`,
        {
          create: () => AutoMovieArchetypeOvalBall.create({ location: { file: "src/executable/cases/ballCases.ts", line: 172, column: 61 }, grip: "two-hand", kind }, seed),
          promises: [
            {
              name: `the ${kind} ball's length is within its rule`,
              read: { type: "extent", along: "x" },
              least: length[0],
              most: length[1],
            },
            {
              name: `the ${kind} ball's girth is within its rule`,
              read: { type: "extent", along: "y" },
              least: girth[0] / Math.PI,
              most: girth[1] / Math.PI,
            },
          ],
        },
      ]),
    ),
  ),
  "ball-puck": {
    create: () => AutoMovieArchetypePuck.create({ location: { file: "src/executable/cases/ballCases.ts", line: 192, column: 51 } }, 3),
    promises: [
      {
        name: "the puck is 76 mm across",
        read: { type: "extent", along: "x" },
        equals: 0.076,
        within: 1e-12,
      },
      {
        name: "the puck is 25 mm thick",
        read: { type: "extent", along: "y" },
        equals: 0.025,
        within: 1e-12,
      },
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
          to: { site: "rim" },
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
          to: { site: "rim" },
          along: "y",
        },
        equals: { read: { type: "extent", along: "y" }, times: 0.5 },
        within: 1e-12,
      },
      {
        name: "the rim spans the puck's whole thickness",
        read: { type: "size", site: "rim", of: "depth" },
        equals: { read: { type: "extent", along: "y" } },
        within: 1e-12,
      },
    ],
  },
  "ball-spherical": {
    create: () => AutoMovieArchetypeSphericalBall.create({ location: { file: "src/executable/cases/ballCases.ts", line: 248, column: 60 }, kind: "football", grip: "two-hand" }, 2),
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
    create: () => AutoMovieArchetypeWaterPoloBall.create({ location: { file: "src/executable/cases/ballCases.ts", line: 264, column: 60 } }, 2),
    promises: [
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
  ...Object.fromEntries(
    [1, 2, 3].map((seed): [string, IArchetypeCase] => [
      `ball-water-polo-rule-${seed}`,
      {
        create: () => AutoMovieArchetypeWaterPoloBall.create({ location: { file: "src/executable/cases/ballCases.ts", line: 306, column: 64 } }, seed),
        promises: [
          {
            // The water polo rules: 68 to 71 cm round, 400 to 450 g.
            name: "the ball's circumference is within the rule",
            read: { type: "extent", along: "x" },
            least: 0.68 / Math.PI,
            most: 0.71 / Math.PI,
          },
          {
            name: "the ball's mass is within the rule",
            read: { type: "mass" },
            least: 0.4,
            most: 0.45,
          },
        ],
      },
    ]),
  ),
};
