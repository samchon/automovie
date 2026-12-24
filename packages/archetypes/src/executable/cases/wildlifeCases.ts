import { AutoMovieGeometryMath } from "@automovie/geometry";
import { CHAIN_INPUTS } from "./internal/CHAIN_INPUTS";
import { AutoMovieArchetypeBird } from "../../models/animals/wildlife/AutoMovieArchetypeBird";
import { AutoMovieArchetypeFish } from "../../models/animals/aquatic/AutoMovieArchetypeFish";
import { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "../../models/animals/wildlife/AutoMovieArchetypeSnake";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

/** The rainbow trout at the middle of its band, 254 to 381 mm (Missouri Department of Conservation). */
const TROUT_LENGTH: number = (0.254 + 0.381) / 2;

/** The corn snake at the middle of its band, 0.76 to 1.22 m (Florida Museum). */
const SNAKE_LENGTH: number = 0.99;

/**
 * Six equal links from the trout's snout to the peduncle at 0.85 of its
 * length.
 */
function troutHinges(): IArchetypePromise[] {
  return [1, 2, 3, 4, 5].map(
    (link: number): IArchetypePromise => ({
      name: `trout hinge ${link} stands ${link} sixths of the way to the peduncle`,
      read: {
        type: "distance",
        from: { at: {} },
        to: { site: `segment${link}` },
        along: "z",
      },
      equals: -(link * 0.85 * TROUT_LENGTH) / 6,
      within: 1e-12,
    }),
  );
}

/** Eleven hinges a twelfth of the snake's length apart, on its axis. */
function snakeHinges(): IArchetypePromise[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].flatMap(
    (link: number): IArchetypePromise[] => [
      {
        name: `snake hinge ${link} stands ${link} twelfths of the length behind the head`,
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: `segment${link}` },
          along: "z",
        },
        equals: -(link * SNAKE_LENGTH) / 12,
        within: 1e-12,
      },
      {
        name: `snake hinge ${link} stands on the axis`,
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: `segment${link}` },
          along: "x",
        },
        equals: 0,
        within: 1e-12,
      },
    ],
  );
}

/** A leg joint of the standing pigeon turned to one end, or past it. */
function leg(
  name: string,
  joint: AutoMovieArchetypeBird.Leg,
  turns: { flexion?: number; abduction?: number; twist?: number },
  promises: readonly IArchetypePromise[] | null,
): Readonly<Record<string, IArchetypeCase>> {
  const { flexion = 0, abduction = 0, twist = 0 } = turns;
  const create = () =>
    AutoMovieArchetypeBird.create({
      location: { file: "src/executable/cases/wildlifeCases.ts", line: 75, column: 5 },
      length: 0.33,
      span: 0.585,
      mass: 0.3225,
    });
  const state = { [joint]: [flexion, abduction, twist] };
  return {
    [`bird-pigeon-${name}`]:
      promises === null
        ? { create, state, faults: true }
        : { create, state, promises },
  };
}

/** The leg joints at the ends of their travel and one degree past them. */
const legs: Readonly<Record<string, IArchetypeCase>> = {
  ...leg("hock-straight", "leftHock", { flexion: 52.5 }, [
    {
      name: "the straight leg measures tibiotarsus and tarsometatarsus, 58.1 and 31.7 mm",
      read: {
        type: "extent",
        parts: ["left-tibiotarsus", "left-tarsometatarsus"],
        along: "z",
      },
      // At 30 degrees off the vertical, with the round leg's own breadth.
      equals: (0.0581 + 0.0317) / 2 + 2 * 0.012 * 0.33 * Math.cos(Math.PI / 6),
      within: 2e-4,
    },
  ]),
  "bird-pigeon-stands-level": {
    create: () =>
      AutoMovieArchetypeBird.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 108, column: 7 },
        length: 0.33,
        span: 0.585,
        mass: 0.3225,
      }),
    promises: [
      {
        name: "the pigeon is as long as stated from its bill to its tail",
        read: { type: "extent", parts: ["bill", "head", "trunk", "tail"], along: "z" },
        equals: 0.33,
        // The round head's facets.
        within: 2e-4,
      },
      {
        name: "the tail lies flat, as thick as a wing",
        read: { type: "extent", parts: ["tail"], along: "y" },
        equals: 0.012 * 0.33,
        within: 1e-9,
      },
      ...(["left", "right"] as const).map(
        (side): IArchetypePromise => ({
          name: `the ${side} toes lie flat on the ground`,
          read: { type: "extent", parts: [`${side}-toes`], along: "y", end: "max" },
          equals: 0.012 * 0.33,
          within: 1e-9,
        }),
      ),
    ],
  },
  "bird-specimen": {
    create: () =>
      AutoMovieArchetypeBird.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 100, column: 7 },
        sizes: "specimen",
        length: 0.2,
        span: 0.36,
        mass: 0.09,
        build: { boneLength: 0.2, humerus: 0.03, ulna: 0.036, tibiotarsus: 0.04, tarsometatarsus: 0.025, middleToe: 0.02, tailRoot: 0.3, tibiaHidden: 0.4 },
      }),
    promises: [
      {
        name: "the bird is as long as stated from its bill to its tail, wherever the tail is rooted",
        read: { type: "extent", parts: ["bill", "head", "trunk", "tail"], along: "z" },
        equals: 0.2,
        // The round head's facets.
        within: 2e-4,
      },
      {
        name: "the arm wing spans the author's humerus and ulna",
        read: {
          type: "distance",
          from: { site: "leftShoulder" },
          to: { site: "leftWrist" },
          along: "x",
        },
        equals: 0.066,
        within: 1e-9,
      },
      {
        name: "the shank is as long as the author's",
        read: {
          type: "extent",
          parts: ["left-tarsometatarsus"],
          along: "y",
        },
        // At 22.5 degrees off the vertical, with the round leg's own breadth.
        equals:
          0.025 * Math.cos(Math.PI / 8) + 2 * 0.012 * 0.2 * Math.sin(Math.PI / 8),
        within: 1e-4,
      },
    ],
  },
  ...leg("hock-past-straight", "leftHock", { flexion: 53.5 }, null),
  ...leg("hock-sideways", "leftHock", { abduction: 1 }, null),
  ...leg("toes-sideways", "leftFoot", { abduction: 1 }, null),
  ...leg("toes-twisted", "rightFoot", { twist: 1 }, null),
  ...leg("knee-twisted-too-far", "rightKnee", { twist: 40 }, null),
};

/** A bird's wing on one side. */
function wing(side: "left" | "right"): Readonly<Record<string, IArchetypeCase>> {
  const sign: number = side === "left" ? 1 : -1;
  const pigeon = {
    location: { file: "src/executable/cases/wildlifeCases.ts", line: 70, column: 18 },
    length: 0.33,
    span: 0.585,
    mass: 0.3225,
  } as const;
  return {
    [`bird-pigeon-${side}-wing-bones`]: {
      create: () => AutoMovieArchetypeBird.create(pigeon),
      promises: [
        {
          name: `the ${side} arm wing spans Johnston's humerus and ulna, 45.4 and 54.9 mm`,
          read: {
            type: "distance",
            from: { site: `${side}Shoulder` },
            to: { site: `${side}Wrist` },
            along: "x",
          },
          equals: sign * (0.0454 + 0.0549),
          within: 1e-12,
        },
        {
          name: `the ${side} hand wing lies under the ${side} arm wing`,
          read: {
            type: "gap",
            from: [`${side}-arm-wing`],
            to: [`${side}-hand-wing`],
          },
          least: 0,
        },
      ],
    },
    [`bird-pigeon-${side}-wing-raised`]: {
      create: () => AutoMovieArchetypeBird.create(pigeon),
      state: { [`${side}Shoulder`]: 40 },
      promises: [
        {
          name: `a positive shoulder travel raises the ${side} wrist at least 50 mm`,
          read: {
            type: "distance",
            from: { site: `${side}Shoulder` },
            to: { site: `${side}Wrist` },
            along: "y",
          },
          least: 0.05,
        },
      ],
    },
    [`bird-pigeon-${side}-hand-swept`]: {
      create: () => AutoMovieArchetypeBird.create(pigeon),
      state: { [`${side}Wrist`]: 60 },
      promises: [
        {
          name: `a positive wrist travel sweeps the ${side} hand back, the cosine of its angle to +Z below -0.8`,
          read: {
            type: "angle",
            from: { site: `${side}Wrist`, axis: "x" },
            to: "z",
          },
          least: 143,
        },
      ],
    },
  };
}

/**
 * The measured bodies of the wild animals: where each hinge stands, and what a
 * joint does when it turns.
 */
export const wildlifeCases: Readonly<Record<string, IArchetypeCase>> = {
  ...wing("left"),
  ...wing("right"),
  ...legs,
  "fish-rainbow-trout": {
    create: () => AutoMovieArchetypeFish.create({ location: { file: "src/executable/cases/wildlifeCases.ts", line: 136, column: 19 },  ...CHAIN_INPUTS.fish }),
    promises: [
      ...troutHinges(),
      {
        name: "the trout weighs FishBase's mass for its length, W = 0.00933 L^3.03 in grams and centimetres",
        read: { type: "mass" },
        equals: (0.00933 * AutoMovieGeometryMath.pow(TROUT_LENGTH * 100, 3.03)) / 1000,
        within: 1e-9,
      },
    ],
  },
  "fish-specimen": {
    create: () =>
      AutoMovieArchetypeFish.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 240, column: 7 },
        sizes: "specimen",
        length: 0.8,
        mass: 4,
        peduncle: 0.7,
        sections: [
          { width: 0.03, depth: 0.05 },
          { width: 0.08, depth: 0.13 },
          { width: 0.09, depth: 0.15 },
          { width: 0.04, depth: 0.09 },
          { width: 0.03, depth: 0.05 },
        ],
        caudalSpread: 0.14,
        dorsalHeight: 0.05,
        pectoralLength: 0.05,
        finThickness: 0.004,
        build: { bend: 30, dorsal: 1 },
      }),
    promises: [
      {
        name: "the author's fish weighs what the author states",
        read: { type: "mass" },
        equals: 4,
        within: 1e-9,
      },
      {
        name: "five sections make four links to the peduncle",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "segment3" },
          along: "z",
        },
        equals: (-3 * 0.7) / 4,
        within: 1e-12,
      },
    ],
  },
  "fish-dorsal-fin-off-body": {
    create: () =>
      AutoMovieArchetypeFish.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 319, column: 7 },
        ...CHAIN_INPUTS.fish,
        build: { dorsal: 6 },
      }),
    faults: "The dorsal fin stands on a link behind the head's.",
  },
  "fish-specimen-without-mass": {
    create: () =>
      AutoMovieArchetypeFish.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 275, column: 7 },
        ...CHAIN_INPUTS.fish,
        sizes: "specimen",
      }),
    faults: true,
  },
  "snake-specimen": {
    create: () =>
      AutoMovieArchetypeSnake.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 285, column: 7 },
        sizes: "specimen",
        length: 4,
        mass: 20,
        headRadius: 0.04,
        radii: Array.from({ length: 25 }, (_, index) => (index < 20 ? 0.05 : 0.02)),
        build: { bend: 50 },
      }),
    promises: [
      {
        name: "25 radii make 24 links of one length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "segment23" },
          along: "z",
        },
        equals: (-23 * 4) / 24,
        within: 1e-9,
      },
    ],
  },
  "insect-honey-bee-feet": {
    create: () =>
      AutoMovieArchetypeInsect.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 309, column: 7 },
        length: 0.0125,
        mass: 0.0001,
      }),
    promises: [
      RESTING_PROMISE,
      ...(["left", "right"] as const).flatMap((side) =>
        [1, 2, 3].map(
          (leg): IArchetypePromise => ({
            name: `${side} foot ${leg} is on the floor`,
            read: {
              type: "distance",
              from: { at: {} },
              to: { parts: [`${side}Leg${leg}Bone2`], align: { y: "min" } },
              along: "y",
            },
            equals: 0,
            within: 1e-12,
          }),
        ),
      ),
    ],
  },
  "insect-honey-bee-folded-clear": {
    create: () =>
      AutoMovieArchetypeInsect.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 334, column: 7 },
        length: 0.0125,
        mass: 0.0001,
      }),
    state: { leftWing: 90 },
    promises: [
      {
        name: "the folded wing lies clear over the body",
        read: {
          type: "gap",
          from: ["leftForewing", "leftHindwing"],
          to: ["thorax", "abdomen", "head"],
        },
        least: 0,
      },
    ],
  },
  "insect-specimen-with-two-pairs-of-wings": {
    create: () => {
      const [wing] = AutoMovieArchetypeInsect.BUILD.wings;
      const [fore, hind] = wing!.blades;
      return AutoMovieArchetypeInsect.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 356, column: 14 },
        sizes: "specimen",
        length: 0.07,
        mass: 0.001,
        build: {
          wings: [
            { ...wing!, id: "ForeWing", blades: [fore!], back: 20 },
            { ...wing!, id: "HindWing", root: [0.08, 0.44, 0.02], blades: [hind!], back: 20 },
          ],
        },
      });
    },
    state: { leftHindWing: 20 },
    promises: [
      {
        name: "each pair of wings has its own hinge",
        read: {
          type: "distance",
          from: { site: "leftForeWing" },
          to: { site: "leftHindWing" },
          along: "z",
        },
        equals: -0.18 * 0.07,
        within: 1e-9,
      },
    ],
  },
  "insect-knee-twisted": {
    create: () =>
      AutoMovieArchetypeInsect.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 386, column: 7 },
        length: 0.0125,
        mass: 0.0001,
      }),
    state: { leftLeg1Joint2: [0, 0, 1] },
    faults: true,
  },
  "insect-honey-bee-wings": {
    create: () =>
      AutoMovieArchetypeInsect.create({
        location: { file: "src/executable/cases/wildlifeCases.ts", line: 155, column: 7 },
        length: 0.0125,
        mass: 0.0001,
      }),
    promises: [
      {
        name: "the two wings are rooted level, side by side",
        read: {
          type: "distance",
          from: { site: "rightWing" },
          to: { site: "leftWing" },
          along: "y",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the two wings are rooted at one distance along the body",
        read: {
          type: "distance",
          from: { site: "rightWing" },
          to: { site: "leftWing" },
          along: "z",
        },
        equals: 0,
        within: 1e-12,
      },
      {
        name: "the left wing is rooted to the left of the right wing",
        read: {
          type: "distance",
          from: { site: "rightWing" },
          to: { site: "leftWing" },
          along: "x",
        },
        least: 1e-6,
      },
    ],
  },
  ...Object.fromEntries(
    (["left", "right"] as const).map(
      (side: "left" | "right"): [string, IArchetypeCase] => [
        `insect-honey-bee-${side}-wing-folded`,
        {
          create: () =>
            AutoMovieArchetypeInsect.create({
              location: { file: "src/executable/cases/wildlifeCases.ts", line: 201, column: 11 },
              length: 0.0125,
              mass: 0.0001,
            }),
          state: { [`${side}Wing`]: 90 },
          promises: [
            {
              name: `a positive travel folds the ${side} wing straight back over the abdomen`,
              read: {
                type: "angle",
                from: { site: `${side}Wing`, axis: "x" },
                to: "z",
              },
              least: 179.99,
            },
          ],
        },
      ],
    ),
  ),
  "snake-corn-snake": {
    create: () => AutoMovieArchetypeSnake.create({ location: { file: "src/executable/cases/wildlifeCases.ts", line: 207, column: 19 },  ...CHAIN_INPUTS.snake }),
    promises: snakeHinges(),
  },
  "snake-corn-snake-bent-neck": {
    create: () => AutoMovieArchetypeSnake.create({ location: { file: "src/executable/cases/wildlifeCases.ts", line: 211, column: 19 },  ...CHAIN_INPUTS.snake }),
    state: { segment1: 30 },
    promises: [
      {
        name: "a neck bent 30 degrees leaves the head's hinge in place",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "segment1" },
          along: "x",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "the body behind a 30 degree bend leaves the straight line by 30 degrees to either side, within 0.01 degree for the hinges' own small height",
        read: {
          type: "angle",
          from: { from: { site: "segment1" }, to: { site: "segment11" } },
          to: "z",
        },
        equals: 150,
        within: 0.01,
      },
    ],
  },
};
