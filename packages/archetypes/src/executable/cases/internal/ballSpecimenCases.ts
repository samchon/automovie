import { AutoMovieArchetypeBall } from "../../../templates/sport/equipment/AutoMovieArchetypeBall";
import * as OriginalBall from "../../../models/sport/equipment/AutoMovieArchetypeBall";
import { AutoMovieArchetypeWaterPoloBall } from "../../../templates/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import * as OriginalWaterPoloBall from "../../../models/sport/equipment/AutoMovieArchetypeWaterPoloBall";
import type { IArchetypeCase } from "../IArchetypeCase";
import { OTHER_KIND_REASON } from "./OTHER_KIND_REASON";
import { asPartCase } from "./asPartCase";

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
    create: () => OriginalBall.AutoMovieArchetypeBall.create({
      kind: "basketball", sizes: "specimen", diameter: 0.18, mass: 0.3,
    }, 1),
    promises: stands(0.18, 0.3)!,
  },
  "ball-specimen-mini-basketball-measured-round": {
    create: () => OriginalBall.AutoMovieArchetypeBall.create({
      kind: "basketball", sizes: "specimen", circumference: 0.56, mass: 0.3,
    }, 1),
    promises: stands(0.56 / Math.PI, 0.3)!,
  },
  // IFAB Law 2: 68 to 70 cm round, so 0.22 m across is 69.1 cm.
  "ball-football-by-its-width": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({
      kind: "football", diameter: 0.22, massKg: 0.43,
    }), { seed: 1 }),
    promises: stands(0.22, 0.43)!,
  },
  "ball-football-wider-than-its-rule": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({
      kind: "football", diameter: 0.23,
    }), { seed: 1 }),
    faults: "circumference 68 to 70 cm",
  },
  // ITF: 6.54 to 6.86 cm across, so 0.21 m round is 6.68 cm.
  "ball-tennis-by-its-girth": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({
      kind: "tennis", circumference: 0.21, massKg: 0.058,
    }), { seed: 1 }),
    promises: stands(0.21 / Math.PI, 0.058)!,
  },
  "ball-golf-narrower-round-than-its-rule": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "golf", circumference: 0.13 }), { seed: 1 }),
    faults: "42.67 mm",
  },
  "ball-puck-with-a-girth": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "puck", circumference: 0.24 }), { seed: 1 }),
    faults: OTHER_KIND_REASON,
  },
  "ball-specimen-golf-below-the-rule": {
    create: () => OriginalBall.AutoMovieArchetypeBall.create({
      kind: "golf", sizes: "specimen", diameter: 0.04115, mass: 0.04593,
    }, 1),
    promises: stands(0.04115, 0.04593)!,
  },
  "ball-golf-lighter-than-its-rule-allows": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "golf", massKg: 0.045 }), { seed: 1 }),
    promises: stands(0.04267, 0.045)!,
  },
  "ball-golf-narrower-than-its-rule": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "golf", diameter: 0.0411 }), { seed: 1 }),
    faults: "42.67 mm",
  },
  "ball-bowling-of-10-lb": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({
      kind: "bowling", diameter: 0.217, massKg: 4.536,
    }), { seed: 1 }),
    promises: stands(0.217, 4.536)!,
  },
  "ball-bowling-over-16-lb": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "bowling", massKg: 7.5 }), { seed: 1 }),
    faults: "16.00 lb",
  },
  "ball-specimen-without-its-mass": {
    create: () => OriginalBall.AutoMovieArchetypeBall.create({
      kind: "football", sizes: "specimen", diameter: 0.15,
    }, 1),
    faults: "mass",
  },
  "ball-wall-fills-the-ball": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({
      kind: "tennis", diameter: 0.067, wall: 0.0335,
    }), { seed: 1 }),
    faults: "fills the hollow part ball",
  },
  "ball-puck-with-a-wall": {
    create: () => asPartCase("case", AutoMovieArchetypeBall.part({ kind: "puck", wall: 0.002 }), { seed: 1 }),
    faults: OTHER_KIND_REASON,
  },
  "ball-specimen-youth-rugby": {
    create: () => OriginalBall.AutoMovieArchetypeBall.create({
      kind: "rugby", sizes: "specimen", diameter: 0.17, length: 0.26, mass: 0.34,
    }, 1),
    promises: [
      ...stands(0.17, 0.34)!,
      { name: "the ball is as long as stated", read: { type: "extent", along: "x" }, equals: 0.26, within: 1e-9 },
    ],
  },
  // A street hockey puck is no regulation puck.
  "ball-specimen-puck": {
    create: () => OriginalBall.AutoMovieArchetypeBall.create({ kind: "puck", sizes: "specimen", diameter: 0.07, length: 0.02, mass: 0.09 }, 1),
    promises: stands(0.02, 0.09)!,
  },
  // A boule: a hollow steel ball that no kind names.
  "ball-of-no-sport": {
    create: () => OriginalBall.AutoMovieArchetypeBall.create({
      form: { shape: "sphere", hollow: true, hard: true, material: "steel" }, diameter: 0.074, mass: 0.7, wall: 0.006,
    }, 1),
    promises: stands(0.074, 0.7)!,
  },
  // A curling stone's shape without its handle: a solid disc.
  "ball-disc-of-no-sport": {
    create: () => OriginalBall.AutoMovieArchetypeBall.create({
      form: { shape: "disc", hard: true, material: "stone" }, diameter: 0.29, length: 0.114, mass: 19,
    }, 1),
    promises: stands(0.114, 19)!,
  },
  ...Object.fromEntries(
    [1, 2, 3].map((seed): [string, IArchetypeCase] => [
      `ball-water-polo-women-rule-${seed}`,
      {
        create: () => asPartCase("case", AutoMovieArchetypeWaterPoloBall.part({ game: "women" }), { seed }),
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
    create: () => OriginalWaterPoloBall.AutoMovieArchetypeWaterPoloBall.create({
      sizes: "specimen", circumference: 0.6, mass: 0.32, wall: 0.003,
    }, 1),
    promises: [
      { name: "the ball is as wide as stated", read: { type: "extent", along: "x" }, equals: 0.6 / Math.PI, within: 1e-9 },
      { name: "the ball weighs what was stated", read: { type: "mass" }, equals: 0.32, within: 1e-9 },
    ],
  },
  "ball-water-polo-specimen-of-a-game": {
    create: () => OriginalWaterPoloBall.AutoMovieArchetypeWaterPoloBall.create({
      sizes: "specimen", game: "women", circumference: 0.6, mass: 0.32,
    }, 1),
    faults: "game",
  },
};
