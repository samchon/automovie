import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypePram } from "../../templates/vehicles/AutoMovieArchetypePram";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { asPartCase } from "./internal/asPartCase";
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
        asPartCase(
          "pram",
          AutoMovieArchetypePram.part({
            ...PRAM_INPUTS,
          }),
          { seed },
        ),
      promises: [
        ...OVERALL,
        {
          name: "the push bar stands at the drawn handle height",
          read: {
            type: "distance",
            from: { at: {} },
            to: { site: "grip" },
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
  options: Pick<AutoMovieArchetypePram.IPartParams, "frontWheels" | "hood"> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypePram.part({
    ...PRAM_INPUTS,
    size: "specimen",
    length: 0.8,
    width: 0.5,
    handleHeight: 1,
    frontWheelDiameter: 0.18,
    rearWheelDiameter: 0.18,
    wheelWidth: 0.045,
    mass: 9,
    ...options,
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
            from: [`${end}LeftSpin-tyre`, `${end}RightSpin-tyre`],
            to: [`body-${end}LeftLeg`, `body-${end}RightLeg`, "body-bassinet"],
          },
          least: 0.004,
        }),
      ),
    ],
  },
  "pram-without-its-own-sizes": {
    create: () => specimen({ length: undefined }),
    faults: "Supply the required measurement",
  },
  "pram-bar-reaching-over-its-bassinet": {
    create: () => specimen({ reach: 0.68 }),
    faults: "Bassinet interior must leave positive length ahead of the push bar.",
  },
  "pram-wheels-wider-than-its-chassis": {
    create: () => specimen({ wheelWidth: 0.235 }),
    faults: "The bassinet's interior lies between the wheels.",
  },
  "pram-wheels-that-leave-its-bar-no-length": {
    create: () => specimen({ wheelWidth: 0.235, wall: 0.005 }),
    faults: "The push bar runs from one of its rods to the other.",
  },
  "pram-rear-wheels-behind-its-bar": {
    create: () => specimen({ rearWheelDiameter: 0.7 }),
    faults: "The rear wheels stand under the push bar's reach.",
  },
  "pram-front-wheels-turned": {
    create: specimen,
    state: { frontLeftSwivel: 90, frontRightSwivel: 90 },
    promises: [
      {
        name: "the turned front wheels pass under the bassinet and inside its legs",
        read: {
          type: "gap",
          from: ["frontLeftSpin-tyre", "frontRightSpin-tyre"],
          to: ["body-bassinet", "body-frontLeftLeg", "body-frontRightLeg", "backLeftSpin-tyre", "backRightSpin-tyre"],
        },
        least: 0.004,
      },
      {
        name: "the turned front wheels pass each other",
        read: { type: "gap", from: ["frontLeftSpin-tyre"], to: ["frontRightSpin-tyre"] },
        least: 0.004,
      },
    ],
  },
  "pram-with-its-front-wheels-fixed": {
    create: () => specimen({}, { frontWheels: "fixed" }),
    promises: [
      ...OVERALL,
      {
        name: "the fixed front wheels turn free of the legs beside them",
        read: {
          type: "gap",
          from: ["frontLeftSpin-tyre", "frontRightSpin-tyre"],
          to: ["body-frontLeftLeg", "body-frontRightLeg", "body-bassinet"],
        },
        least: 0.004,
      },
    ],
  },
  "pram-hood-open": {
    create: () => specimen({}, { hood: { radius: 0.24, cover: 120 } }),
    promises: [
      {
        // Its lip lies ahead of the top and its foot behind it. The upper edge of
        // the gore between them, at 0.232 m, stands ten degrees off the upright.
        name: "the open hood stands as high over the bed's walls as its middle gore reaches",
        read: { type: "extent", parts: ["body-hoodFoot", "hoodFold-middle", "hood-lip"], along: "y" },
        equals: 0.232 * AutoMovieGeometryMath.cos(Math.PI / 18),
        within: 1e-6,
      },
    ],
  },
  "pram-hood-folded": {
    create: () => specimen({}, { hood: { radius: 0.24, cover: 120 } }),
    state: { hood: 80 },
    promises: [
      {
        name: "the folded hood lies low over the front of the bed",
        read: { type: "extent", parts: ["body-hoodFoot", "hoodFold-middle", "hood-lip"], along: "y" },
        most: 0.16,
      },
    ],
  },
  "pram-front-wheels-under-a-low-bassinet": {
    create: () => specimen({ clearance: 0.02 }),
    faults: "The front wheels turn about their pins under the bassinet.",
  },
  "pram-wheels-without-spokes": {
    create: () => specimen({ frontWheelDiameter: 0.1 }),
    faults: "A wheel's spokes reach from its hub to its rim.",
  },
  "pram-brake-pressed": {
    create: () =>
      asPartCase(
        "pram",
        AutoMovieArchetypePram.part({
          ...PRAM_INPUTS,
          brake: { travel: 25, pedalLength: 0.08, pedalWidth: 0.07 },
        }),
        { seed: 1 },
      ),
    state: { brake: 25 },
    promises: [
      {
        name: "the pressed pedal lies below the axle",
        read: {
          type: "distance",
          from: { site: "brakePedal" },
          to: { parts: ["body-backAxle"] },
          along: "y",
        },
        least: 0.005,
      },
    ],
  },
};
