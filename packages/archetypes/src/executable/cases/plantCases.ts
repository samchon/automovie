import { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { refusalCases } from "./internal/refusalCases";

/** The model's lowest point is the ground at `y = 0`. */
const GROUND: IArchetypePromise = {
  name: "it stands on the ground",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/**
 * A hinge at the ground whose `+X` runs up its stem: at rest the stem stands
 * up (its cosine to `+Y` above 0.7), and a quarter turn of travel leans it
 * toward `+Z` (that cosine above 0.3).
 */
function stem(
  name: string,
  create: IArchetypeCase["create"],
  joints: readonly string[],
): Readonly<Record<string, IArchetypeCase>> {
  return Object.fromEntries(
    joints.flatMap((joint: string): [string, IArchetypeCase][] => [
      [
        `${name}-${joint}-stands`,
        {
          create,
          promises: [
            {
              name: `${joint} stands up`,
              read: {
                type: "angle",
                from: { site: joint, axis: "x" },
                to: "y",
              },
              most: 45.6,
            },
          ],
        },
      ],
      [
        `${name}-${joint}-leans`,
        {
          create,
          state: { [joint]: 45 },
          promises: [
            {
              name: `a positive travel leans ${joint} toward +Z`,
              read: {
                type: "angle",
                from: { site: joint, axis: "x" },
                to: "z",
              },
              most: 72.5,
            },
          ],
        },
      ],
    ]),
  );
}

const FILE = "src/executable/cases/plantCases.ts";

/** A tall flower of one wide bloom, with a change of its form or bloom. */
const ownFlower = (changes: {
  bloom?: number;
  form?: Partial<AutoMovieArchetypeFlower.IForm>;
}) =>
  AutoMovieArchetypeFlower.create({
    location: { file: FILE, line: 80, column: 3 },
    source: "specimen",
    height: 2,
    bloom: changes.bloom ?? 0.3,
    leaf: 0.25,
    mass: 1.2,
    form: { tilt: 60, leaves: 5, stemRadius: 0.012, ...changes.form },
    colors: { rays: "#f2b705", disc: "#4a2c17" },
  });

/** A bunchgrass of three culms whose racemes take their upper share. */
const ownGrass = (raceme: number) =>
  AutoMovieArchetypeGrass.create({
    location: { file: FILE, line: 94, column: 3 },
    source: "specimen",
    height: 1.5,
    width: 1,
    blade: 0.6,
    bladeWidth: 0.006,
    mass: 0.5,
    form: { blades: 20, culms: 3, raceme },
  });

/** A low round shrub of its author's form. */
const ownShrub = (form: Partial<AutoMovieArchetypeShrub.IForm>) =>
  AutoMovieArchetypeShrub.create({
    location: { file: FILE, line: 107, column: 3 },
    source: "specimen",
    height: 1,
    width: 1.2,
    mass: 3,
    form,
  });

/** Plants that bend in the wind, and the relief tent. */
export const plantCases: Readonly<Record<string, IArchetypeCase>> = {
  "flower-of-own-sizes": {
    create: () => ownFlower({}),
    promises: [
      {
        name: "the stem ends where the tilted bloom's back takes over",
        read: { type: "extent", parts: ["stem"], along: "y" },
        equals: 2 - 0.15 * Math.sin(Math.PI / 3),
        within: 1e-9,
      },
      {
        name: "the bloom is as wide as its author says",
        read: { type: "extent", parts: ["rays"], along: "x" },
        equals: 0.3,
        within: 2e-3,
      },
    ],
  },
  ...refusalCases(ownFlower, {
    "flower-disc-wider-than-rays": [{ form: { disc: 1.2 } }, "disc reaches"],
    "flower-bloom-wider-than-height": [
      { bloom: 5 },
      "The stem rises from the ground to the bloom.",
    ],
  }),
  "grass-of-own-sizes": {
    create: () => ownGrass(0.25),
    promises: [
      {
        name: "a raceme begins three quarters up its culm",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["raceme-0"], align: { y: "min" } },
          along: "y",
        },
        equals: 1.125,
        within: 1e-3,
      },
      {
        name: "the third culm turns too",
        read: { type: "size", site: "culm2", of: "travel" },
        equals: 90,
      },
    ],
  },
  "grass-raceme-longer-than-culm": {
    create: () => ownGrass(1.2),
    refused: true,
  },
  "shrub-of-own-sizes": {
    create: () => ownShrub({ crownBase: 0.3, stems: 5 }),
    promises: [
      {
        name: "the fifth stem turns too",
        read: { type: "size", site: "stem4", of: "travel" },
        equals: 90,
      },
      {
        name: "the crown begins at its author's share of the height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["sector-0"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.3,
        within: 1e-6,
      },
    ],
  },
  ...refusalCases(ownShrub, {
    "shrub-crown-under-ground": [
      { crownBase: -0.1 },
      "The crown begins above the ground.",
    ],
    "shrub-stems-out-of-crown": [
      { stemHeart: 1 },
      "The stems end inside the crown.",
    ],
  }),
  ...stem(
    "flower-daisy",
    () =>
      AutoMovieArchetypeFlower.create(
        {
          location: {
            file: "src/executable/cases/plantCases.ts",
            line: 77,
            column: 7,
          },
          mass: 0.00213,
        },
        1,
      ),
    ["stem"],
  ),
  ...stem(
    "grass-bluestem",
    () =>
      AutoMovieArchetypeGrass.create(
        {
          location: {
            file: "src/executable/cases/plantCases.ts",
            line: 92,
            column: 7,
          },
        },
        1,
      ),
    ["culm0", "culm1", "culm2", "culm3", "culm4"],
  ),
  ...stem(
    "shrub",
    () =>
      AutoMovieArchetypeShrub.create(
        {
          location: {
            file: "src/executable/cases/plantCases.ts",
            line: 106,
            column: 7,
          },
        },
        1,
      ),
    ["stem0", "stem1", "stem2"],
  ),
  "flower-daisy-ground": {
    create: () =>
      AutoMovieArchetypeFlower.create(
        {
          location: {
            file: "src/executable/cases/plantCases.ts",
            line: 119,
            column: 7,
          },
          mass: 0.00213,
        },
        1,
      ),
    promises: [GROUND],
  },
  "tent-relief-family": {
    create: () =>
      AutoMovieArchetypeTent.create(
        {
          location: { file: "src/executable/cases/plantCases.ts", line: 87, column: 7 },
          kind: "reliefFamily",
        },
        1,
      ),
    promises: [
      GROUND,
      {
        name: "its ridge stands at 2.2 m within the specification's 3 %",
        read: { type: "extent", along: "y" },
        equals: 2.2,
        within: 0.03 * 2.2 + 0.001,
      },
    ],
  },
};
