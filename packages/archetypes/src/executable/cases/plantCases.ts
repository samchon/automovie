import { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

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

/** Plants that bend in the wind, and the relief tent. */
export const plantCases: Readonly<Record<string, IArchetypeCase>> = {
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
        name: "its ridge stands at 2.2 m within a roof slab",
        read: { type: "extent", along: "y" },
        equals: 2.2,
        within: 4 * AutoMovieArchetypeTent.SLAB,
      },
    ],
  },
};
