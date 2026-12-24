import { AutoMovieArchetypePuck } from "../../../models/sport/ball/AutoMovieArchetypePuck";
import { AutoMovieArchetypeBall } from "../../../models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeOvalBall } from "../../../models/sport/equipment/AutoMovieArchetypeOvalBall";
import { AutoMovieArchetypeSphericalBall } from "../../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { AutoMovieArchetypeWaterPoloBall } from "../../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import type { IArchetypeCase } from "../IArchetypeCase";
import { OTHER_KIND_REASON } from "./OTHER_KIND_REASON";

const location = { file: "src/executable/cases/internal/ballSpecimenCases.ts", line: 8, column: 7 };

/** A ball lies on the ground and is as high as its stated diameter. */
const stands = (diameter: number, mass: number): IArchetypeCase["promises"] => [
  {
    name: "the ball rests on the ground",
    read: { type: "distance", from: { at: {} }, to: { parts: null, align: { y: "min" } }, along: "y" },
    equals: 0,
    within: 1e-9,
  },
  { name: "the ball is as high as stated", read: { type: "extent", along: "y" }, equals: diameter, within: 1e-9 },
  { name: "the ball weighs what was stated", read: { type: "mass" }, equals: mass, within: 1e-9 },
];

/** Balls of their authors' own sizes, and the bounds that rules set on one side. */
export const ballSpecimenCases: Readonly<Record<string, IArchetypeCase>> = {
  // A mini basketball is smaller and lighter than FIBA's size 7.
  "ball-specimen-mini-basketball": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "basketball", grip: "two-hand", sizes: "specimen", diameter: 0.18, mass: 0.3,
    }, 1),
    promises: stands(0.18, 0.3)!,
  },
  "ball-specimen-mini-basketball-measured-round": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "basketball", grip: "two-hand", sizes: "specimen", circumference: 0.56, mass: 0.3,
    }, 1),
    promises: stands(0.56 / Math.PI, 0.3)!,
  },
  // IFAB Law 2: 68 to 70 cm round, so 0.22 m across is 69.1 cm.
  "ball-football-by-its-width": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "football", grip: "two-hand", diameter: 0.22, mass: 0.43,
    }, 1),
    promises: stands(0.22, 0.43)!,
  },
  "ball-football-wider-than-its-rule": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "football", grip: "two-hand", diameter: 0.23,
    }, 1),
    refused: "circumference 68 to 70 cm",
  },
  // ITF: 6.54 to 6.86 cm across, so 0.21 m round is 6.68 cm.
  "ball-tennis-by-its-girth": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "tennis", grip: "power", circumference: 0.21, mass: 0.058,
    }, 1),
    promises: stands(0.21 / Math.PI, 0.058)!,
  },
  "ball-golf-narrower-round-than-its-rule": {
    create: () => AutoMovieArchetypeSphericalBall.create({ location, kind: "golf", grip: "power", circumference: 0.13 }, 1),
    refused: "42.67 mm",
  },
  "ball-of-a-width-and-a-girth": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "football", grip: "two-hand", diameter: 0.22, circumference: 0.69,
    }, 1),
    refused: "A law owns the quantity or its option is inactive.",
  },
  "ball-puck-with-a-girth": {
    create: () => AutoMovieArchetypeBall.create({ location, kind: "puck", grip: "power", circumference: 0.24 }, 1),
    refused: OTHER_KIND_REASON,
  },
  "ball-specimen-golf-below-the-rule": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "golf", grip: "power", sizes: "specimen", diameter: 0.04115, mass: 0.04593,
    }, 1),
    promises: stands(0.04115, 0.04593)!,
  },
  "ball-golf-lighter-than-its-rule-allows": {
    create: () => AutoMovieArchetypeSphericalBall.create({ location, kind: "golf", grip: "power", mass: 0.045 }, 1),
    promises: stands(0.04267, 0.045)!,
  },
  "ball-golf-narrower-than-its-rule": {
    create: () => AutoMovieArchetypeSphericalBall.create({ location, kind: "golf", grip: "power", diameter: 0.0411 }, 1),
    refused: "42.67 mm",
  },
  "ball-bowling-of-10-lb": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "bowling", grip: "two-hand", diameter: 0.217, mass: 4.536,
    }, 1),
    promises: stands(0.217, 4.536)!,
  },
  "ball-bowling-over-16-lb": {
    create: () => AutoMovieArchetypeSphericalBall.create({ location, kind: "bowling", grip: "two-hand", mass: 7.5 }, 1),
    refused: "16.00 lb",
  },
  "ball-specimen-without-its-mass": {
    create: () => AutoMovieArchetypeBall.create({
      location, kind: "football", grip: "two-hand", sizes: "specimen", diameter: 0.15,
    }, 1),
    refused: "mass",
  },
  "ball-wall-fills-the-ball": {
    create: () => AutoMovieArchetypeSphericalBall.create({
      location, kind: "tennis", grip: "power", diameter: 0.067, wall: 0.0335,
    }, 1),
    refused: "fills the hollow part ball",
  },
  "ball-puck-with-a-wall": {
    create: () => AutoMovieArchetypeBall.create({ location, kind: "puck", grip: "power", wall: 0.002 }, 1),
    refused: OTHER_KIND_REASON,
  },
  "ball-specimen-youth-rugby": {
    create: () => AutoMovieArchetypeOvalBall.create({
      location, kind: "rugby", grip: "two-hand", sizes: "specimen", diameter: 0.17, length: 0.26, mass: 0.34,
    }, 1),
    promises: [
      ...stands(0.17, 0.34)!,
      { name: "the ball is as long as stated", read: { type: "extent", along: "x" }, equals: 0.26, within: 1e-9 },
    ],
  },
  // A street hockey puck is no regulation puck.
  "ball-specimen-puck": {
    create: () => AutoMovieArchetypePuck.create({ location, sizes: "specimen", diameter: 0.07, length: 0.02, mass: 0.09 }, 1),
    promises: stands(0.02, 0.09)!,
  },
  ...Object.fromEntries(
    [1, 2, 3].map((seed): [string, IArchetypeCase] => [
      `ball-water-polo-women-rule-${seed}`,
      {
        create: () => AutoMovieArchetypeWaterPoloBall.create({ location, game: "women" }, seed),
        promises: [
          {
            name: "the ball's circumference is within the women's rule",
            read: { type: "extent", along: "x" },
            least: 0.65 / Math.PI,
            most: 0.67 / Math.PI,
          },
          { name: "the ball's mass is within the rule", read: { type: "mass" }, least: 0.4, most: 0.45 },
        ],
      },
    ]),
  ),
  "ball-specimen-water-polo-youth": {
    create: () => AutoMovieArchetypeWaterPoloBall.create({
      location, sizes: "specimen", circumference: 0.6, mass: 0.32, wall: 0.003,
    }, 1),
    promises: [
      { name: "the ball is as wide as stated", read: { type: "extent", along: "x" }, equals: 0.6 / Math.PI, within: 1e-9 },
      { name: "the ball weighs what was stated", read: { type: "mass" }, equals: 0.32, within: 1e-9 },
    ],
  },
  "ball-water-polo-specimen-of-a-game": {
    create: () => AutoMovieArchetypeWaterPoloBall.create({
      location, sizes: "specimen", game: "women", circumference: 0.6, mass: 0.32,
    }, 1),
    refused: "game",
  },
};
