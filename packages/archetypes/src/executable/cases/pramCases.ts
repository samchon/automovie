import { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { PRAM_INPUTS } from "./internal/PRAM_INPUTS";

/** The whole pram, wheels and push bar included, is as long and wide as stated. */
const OVERALL: readonly IArchetypePromise[] = (
  [
    ["z", "length"],
    ["x", "width"],
  ] as const
).map(([along, id]) => ({
  name: `the pram's ${id} runs over everything it has`,
  read: { type: "extent", along },
  equals: { read: { type: "dimension", id } },
}));

/** A pram drawn at seeds 1 and 5: its drawn length and handle height hold on the model. */
function pram(seed: number): Readonly<Record<string, IArchetypeCase>> {
  return {
    [`pram-seed-${seed}`]: {
      create: () =>
        AutoMovieArchetypePram.create(
          {
            location: { file: "src/executable/cases/pramCases.ts", line: 10, column: 9 },
            ...PRAM_INPUTS,
          },
          seed,
        ),
      promises: [
        ...OVERALL,
        {
          name: "the push bar stands at the drawn handle height",
          read: {
            type: "distance",
            from: { at: {} },
            to: { site: "handle" },
            along: "y",
          },
          equals: { read: { type: "dimension", id: "handleHeight" } },
        },
      ],
    },
  };
}

const specimen = (
  change: Partial<Record<AutoMovieArchetypePram.Dimension, number>> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypePram.create({
    location: { file: "src/executable/cases/pramCases.ts", line: 64, column: 3 },
    ...PRAM_INPUTS,
    size: "specimen",
    length: 0.8,
    width: 0.5,
    handleHeight: 1,
    frontWheelDiameter: 0.18,
    rearWheelDiameter: 0.18,
    wheelWidth: 0.045,
    mass: 9,
    ...change,
  });

/** The pram's overall sizes, its brake, and what leaves its bassinet no room. */
export const pramCases: Readonly<Record<string, IArchetypeCase>> = {
  ...pram(1),
  ...pram(5),
  "pram-specimen": {
    create: specimen,
    promises: [
      ...OVERALL,
      ...(["front", "back"] as const).map(
        (end): IArchetypePromise => ({
          name: `the ${end} wheels turn free of the legs beside them`,
          read: {
            type: "gap",
            from: [`${end}LeftWheel`, `${end}RightWheel`],
            to: [`${end}LeftLeg`, `${end}RightLeg`, "bassinet"],
          },
          least: 0.004,
        }),
      ),
    ],
  },
  "pram-without-its-own-sizes": {
    create: () => specimen({ length: undefined }),
    refused: "Supply the required measurement",
  },
  "pram-bar-reaching-over-its-bassinet": {
    create: () => specimen({ reach: 0.68 }),
    refused: "Bassinet interior must leave positive length ahead of the push bar.",
  },
  "pram-wheels-wider-than-its-chassis": {
    create: () => specimen({ wheelWidth: 0.22 }),
    refused: "The bassinet's interior lies between the wheels.",
  },
  "pram-rear-wheels-behind-its-bar": {
    create: () => specimen({ rearWheelDiameter: 0.7 }),
    refused: "The rear wheels stand under the push bar's reach.",
  },
  "pram-brake-pressed": {
    create: () =>
      AutoMovieArchetypePram.create({
        location: { file: "src/executable/cases/pramCases.ts", line: 50, column: 7 },
        ...PRAM_INPUTS,
        brake: { travel: 25, pedalLength: 0.08, pedalWidth: 0.07 },
      }, 1),
    state: { brake: 25 },
    promises: [
      {
        name: "the pressed pedal lies below the axle",
        read: {
          type: "distance",
          from: { site: "brakePedal" },
          to: { parts: ["backAxle"] },
          along: "y",
        },
        least: 0.005,
      },
    ],
  },
};
