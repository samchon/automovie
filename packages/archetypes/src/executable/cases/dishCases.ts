import { ACCESSORY_INPUTS } from "./internal/ACCESSORY_INPUTS";
import { STATIONERY_INPUTS } from "./internal/STATIONERY_INPUTS";
import { AutoMovieArchetypeBowl } from "../../templates/props/AutoMovieArchetypeBowl";
import { AutoMovieArchetypePaper } from "../../templates/props/AutoMovieArchetypePaper";
import { AutoMovieArchetypePen } from "../../templates/props/AutoMovieArchetypePen";
import { AutoMovieArchetypeAshtray } from "../../templates/props/AutoMovieArchetypeAshtray";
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
      stands("rest", 0),
    ],
  };
}

/** An open dish of a read model: its own size and a floor inside it. */
function dish(
  create: IArchetypeCase["create"],
  { diameter }: { readonly diameter?: number },
  floor: number,
): IArchetypeCase {
  return {
    create,
    promises: [
      RESTING,
      measures("x", "diameter"),
      measures("y", "height"),
      {
        name: "the named model is the one built",
        read: { type: "extent", along: "x" },
        equals: diameter!,
        within: 1e-9,
      },
      stands("edge", { read: { type: "dimension", id: "height" } }),
      stands("inside", floor),
    ],
  };
}

/** The facts of wipes, portions, dishes, a sheet of paper and a pen. */
export const dishCases: Readonly<Record<string, IArchetypeCase>> = {
  "dish-cleaning-cloth": wiper({
    kind: "cloth",
  }),
  "dish-cleaning-cloth-of-an-own-size": wiper({
    kind: "cloth",
    width: 0.3,
    length: 0.2,
    thickness: 0.006,
    mass: 0.03,
  }),
  "dish-cleaning-sponge-of-an-own-size": wiper({
    kind: "sponge",
    width: 0.1,
    length: 0.16,
    thickness: 0.05,
    mass: 0.02,
  }),
  "dish-cleaning-cloth-without-width-faulty": {
    create: () =>
      AutoMovieArchetypeCleaning.create({
        kind: "cloth",
        width: 0,
      }, 1),
    faults: "Expected a positive width.",
  },
  "dish-cleaning-sponge": wiper({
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
  "dish-portion-zero-width-faulty": {
    create: () => AutoMovieArchetypeFoodPortion.create({ kind: "steak", fixed: { width: 0 } }),
    faults: "Expected a positive width.",
  },
  "dish-vessel-ashtray": dish(
    () => AutoMovieArchetypeAshtray.part({ model: "harris" }),
    AutoMovieArchetypeAshtray.MODELS.harris,
    AutoMovieArchetypeAshtray.BUILD.floor,
  ),
  "dish-vessel-ashtray-zero-diameter-faulty": {
    create: () => AutoMovieArchetypeAshtray.part({ model: "harris", diameter: 0 }),
    faults: "Expected a positive radius.",
  },
  "dish-vessel-bowl": dish(
    () => AutoMovieArchetypeBowl.part({ model: "sunnyDay18" }),
    AutoMovieArchetypeBowl.MODELS.sunnyDay18,
    AutoMovieArchetypeBowl.BUILD.floor,
  ),
  "dish-vessel-bowl-zero-diameter-faulty": {
    create: () => AutoMovieArchetypeBowl.part({ model: "sunnyDay18", diameter: 0 }),
    faults: "Expected a positive radius.",
  },
  "dish-stationery-paper": {
    create: () => AutoMovieArchetypePaper.part({ ...STATIONERY_INPUTS.paper, kg: STATIONERY_INPUTS.paper.mass, format: "sheet" }),
    promises: [RESTING, measures("x", "width"), measures("z", "length")],
  },
  "dish-stationery-pen": {
    create: () => AutoMovieArchetypePen.part({ ...STATIONERY_INPUTS.pen, kg: STATIONERY_INPUTS.pen.mass }),
    promises: [RESTING, measures("z", "length")],
  },
};
