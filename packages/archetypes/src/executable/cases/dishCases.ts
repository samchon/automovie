import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeStationery } from "../../models/props/equipment/AutoMovieArchetypeStationery";
import { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { AutoMovieArchetypeCleaning } from "../../models/props/household/AutoMovieArchetypeCleaning";
import { AutoMovieArchetypeFoodPortion } from "../../models/props/household/AutoMovieArchetypeFoodPortion";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

/** The model's lowest point is on the surface it is placed on. */
const RESTING: IArchetypePromise = {
  name: "the model rests at height zero",
  read: {
    type: "distance",
    from: { at: {} },
    to: { parts: null, align: { y: "min" } },
    along: "y",
  },
  equals: 0,
  within: 1e-9,
};

/** The model spans one of its own dimensions along one axis. */
function measures(
  along: "x" | "y" | "z",
  dimension: string,
): IArchetypePromise {
  return {
    name: `the model spans its ${dimension} along ${along}`,
    read: { type: "extent", along },
    equals: { read: { type: "dimension", id: dimension } },
    within: 1e-9,
  };
}

/** A contact stands at a stated height above the surface. */
function stands(
  site: string,
  height: IArchetypePromise.Bound,
): IArchetypePromise {
  return {
    name: `the ${site} contact stands at its height`,
    read: { type: "distance", from: { at: {} }, to: { site }, along: "y" },
    equals: height,
    within: 1e-9,
  };
}

/** A wiping thing: its stated size, its hold at the middle and its underside. */
function wiper(
  params: AutoMovieArchetypeCleaning.IParams,
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeCleaning.create(params, 1),
    promises: [
      RESTING,
      measures("x", "width"),
      measures("y", "thickness"),
      measures("z", "length"),
      stands("grip", {
        read: { type: "dimension", id: "thickness" },
        times: 0.5,
      }),
      stands("face", 0),
    ],
  };
}

/** A plated portion: a slab a fork and knife meet on its upper face. */
function portion(
  kind: AutoMovieArchetypeFoodPortion.Kind,
  fixed?: AutoMovieArchetypeFoodPortion.IParams["fixed"],
): IArchetypeCase {
  const height: IArchetypePromise.Bound = {
    read: { type: "dimension", id: "height" },
  };
  return {
    create: () =>
      AutoMovieArchetypeFoodPortion.create({
        location: {
          file: "src/executable/cases/dishCases.ts",
          line: 74,
          column: 7,
        },
        kind,
        fixed,
      }),
    promises: [
      RESTING,
      measures("x", "width"),
      measures("y", "height"),
      measures("z", "depth"),
      stands("top", height),
      stands("pick", height),
      stands("base", 0),
    ],
  };
}

/** An open dish read from a saved recipe: its own size and a floor inside it. */
function dish(
  recipe: { kind: "ashtray"; model: "harris" } | { kind: "bowl"; model: "sunnyDay18" },
  diameter: number,
): IArchetypeCase {
  return {
    create: () =>
      AutoMovieArchetypeVessel.create({
        location: {
          file: "src/executable/cases/dishCases.ts",
          line: 92,
          column: 7,
        },
        ...recipe,
      }),
    promises: [
      RESTING,
      measures("x", "diameter"),
      measures("y", "height"),
      {
        name: "the saved model is the one built",
        read: { type: "extent", along: "x" },
        equals: diameter,
        within: 1e-9,
      },
      stands("rim", { read: { type: "dimension", id: "height" } }),
      stands("inside", AutoMovieArchetypeVessel.WALL),
    ],
  };
}

/** A saved sheet or pen: the producer's model at the size the recipe states. */
function stationery(
  params: AutoMovieArchetypeStationery.IParams,
  promises: readonly IArchetypePromise[],
): IArchetypeCase {
  return {
    create: () => AutoMovieArchetypeStationery.create(params),
    promises: [RESTING, ...promises],
  };
}

/** The facts of wipes, portions, dishes and saved stationery. */
export const dishCases: Readonly<Record<string, IArchetypeCase>> = {
  "dish-cleaning-cloth": wiper({
    location: {
      file: "src/executable/cases/dishCases.ts",
      line: 132,
      column: 26,
    },
    kind: "cloth",
  }),
  "dish-cleaning-cloth-of-an-own-size": wiper({
    location: { file: "src/executable/cases/dishCases.ts", line: 153, column: 48 },
    kind: "cloth",
    width: 0.3,
    length: 0.2,
    thickness: 0.006,
    mass: 0.03,
  }),
  "dish-cleaning-sponge-of-an-own-size": wiper({
    location: { file: "src/executable/cases/dishCases.ts", line: 161, column: 49 },
    kind: "sponge",
    width: 0.1,
    length: 0.16,
    thickness: 0.05,
    mass: 0.02,
  }),
  "dish-cleaning-cloth-without-width-refused": {
    create: () =>
      AutoMovieArchetypeCleaning.create({
        location: { file: "src/executable/cases/dishCases.ts", line: 171, column: 7 },
        kind: "cloth",
        width: 0,
      }),
    refused: "Value outside The object has a width.",
  },
  "dish-cleaning-sponge": wiper({
    location: {
      file: "src/executable/cases/dishCases.ts",
      line: 140,
      column: 27,
    },
    ...ACCESSORY_INPUTS.cleaning.sponge,
    thickness: 0.017,
  }),
  "dish-portion-of-an-own-size": portion("steak", {
    width: 0.2,
    height: 0.035,
    depth: 0.12,
    mass: 0.6,
  }),
  "dish-portion-steak": portion("steak"),
  "dish-portion-piece": portion("piece"),
  "dish-portion-morsel": portion("morsel"),
  "dish-vessel-ashtray": dish(
    { kind: "ashtray", model: "harris" },
    AutoMovieArchetypeVessel.MODELS.ashtray!.harris.diameter!,
  ),
  "dish-vessel-bowl": dish(
    { kind: "bowl", model: "sunnyDay18" },
    AutoMovieArchetypeVessel.MODELS.bowl!.sunnyDay18.diameter!,
  ),
  "dish-stationery-paper": stationery({ location: { file: "src/executable/cases/dishCases.ts", line: 135, column: 28 },  ...STATIONERY_INPUTS.paper }, [
    measures("x", "width"),
    measures("z", "length"),
  ]),
  "dish-stationery-pen": stationery({ location: { file: "src/executable/cases/dishCases.ts", line: 139, column: 26 },  ...STATIONERY_INPUTS.pen }, [measures("z", "length")]),
};
