import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFood } from "../../props/household/AutoMovieArchetypeFood";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { FOOD_BANDS } from "./FOOD_BANDS";
import { FOOD_KNUCKLE } from "./FOOD_KNUCKLE";
import { FOOD_MODELS } from "./FOOD_MODELS";
import { FOOD_NAMES } from "./FOOD_NAMES";
import { FOOD_STALK } from "./FOOD_STALK";
import { FOOD_TEAR } from "./FOOD_TEAR";
import { FOOD_UNITS } from "./FOOD_UNITS";

type Values = Readonly<Record<AutoMovieArchetypeFood.Dimension, number>>;
type Site = IAutoMovieModelSite<AutoMovieArchetypeFood.Affordance>;
type Form = Pick<
  IAutoMovieModelDeclaration<
    AutoMovieArchetypeFood.Affordance,
    AutoMovieArchetypeFood.Dimension
  >,
  "parts" | "connections" | "joints" | "sites"
>;

/** A loaf of bread, an apple or a chicken drumstick lying on the floor. */
export function createFoodArchetype(
  params: AutoMovieArchetypeFood.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFood.Affordance,
  AutoMovieArchetypeFood.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(drawFood(params, seed));
  if (!dimensions.success) return dimensions;
  const { kind } = dimensions.value.choices;
  const d = dimensions.value.values as Values;
  const forms = {
    bread: declareBread,
    apple: declareApple,
    drumstick: declareDrumstick,
  };
  return AutoMovieArchetype.compile({
    id: params.id,
    name: FOOD_NAMES[kind],
    dimensions: dimensions.value,
    ...forms[kind](d),
    physics: { mass: d.mass, material: "food" },
  });
}

/** An apple is one of USDA's four portion sizes whole. */
function drawFood(
  params: AutoMovieArchetypeFood.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeFood.Dimension,
  { kind: AutoMovieArchetypeFood.Kind }
> {
  return {
    family: "food",
    units: FOOD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          bread: {
            bands: FOOD_BANDS.bread,
            choices: { model: { value: params.model, options: {} } },
          },
          apple: {
            bands: FOOD_BANDS.apple,
            choices: {
              model: {
                value: params.model,
                options: Object.fromEntries(
                  Object.entries(FOOD_MODELS.apple!).map(([model, figures]) => [
                    model,
                    { figures },
                  ]),
                ),
              },
            },
          },
          drumstick: {
            bands: FOOD_BANDS.drumstick,
            choices: { model: { value: params.model, options: {} } },
          },
        },
      },
    },
  };
}

/** Two halves meeting at the middle: one held, the other drawn away along X. */
function declareBread({ length, width, height }: Values): Form {
  const from = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  const half: number = sumArchetypeTerms([0.5, length]);
  return {
    parts: ["half", "torn"].map(
      (id): IAutoMovieModelElement => ({
        id,
        shape: { type: "box", width: half, height, depth: width },
        color: "#c98f4e",
      }),
    ),
    connections: [
      {
        parent: { part: null },
        child: { part: "half", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "half", align: { x: "max" } },
        child: { part: "torn", align: { x: "min" } },
      },
    ],
    joints: [
      {
        id: "tear",
        kind: "slider",
        at: {
          part: "torn",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: height,
        travel: FOOD_TEAR,
        carries: ["torn"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: { part: "half", align: { x: "max" }, facing: from },
        grip: "power",
        aperture: height,
      },
      {
        id: "hold",
        kind: "handle",
        symmetry: "half",
        at: { part: "half", facing: from },
        grip: "power",
        aperture: height,
      },
      declareBite("half", { x: "min" }),
    ],
  };
}

/** The meat toward `-X` on the floor, the bare knuckle on its axis beyond. */
function declareDrumstick({ length, diameter }: Values): Form {
  const radius: number = sumArchetypeTerms([0.5, diameter]);
  const tail: number = sumArchetypeTerms([-0.5, length]);
  const shoulder: number = sumArchetypeTerms(
    [0.5, length],
    [-FOOD_KNUCKLE.length],
  );
  const end = { part: "meat", align: { y: "max" } } as const;
  return {
    parts: [
      {
        id: "meat",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: tail, y: radius } },
          to: {
            part: null,
            offset: { x: shoulder, y: radius },
          },
        },
        color: "#b5703a",
      },
      {
        id: "knuckle",
        shape: {
          type: "strut",
          radius: FOOD_KNUCKLE.diameter / 2,
          from: end,
          to: { ...end, offset: { y: FOOD_KNUCKLE.length } },
        },
        color: "#ece3d0",
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "knuckle",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        aperture: FOOD_KNUCKLE.diameter,
        length: FOOD_KNUCKLE.length,
      },
      declareBite("meat", { y: "min" }),
    ],
  };
}

/** One ball standing on its base, its stalk up. */
function declareApple({ diameter }: Values): Form {
  const top = { part: "flesh", align: { y: "max" } } as const;
  return {
    parts: [
      {
        id: "flesh",
        shape: { type: "sphere", radius: sumArchetypeTerms([0.5, diameter]) },
        color: "#b8322a",
      },
      {
        id: "stalk",
        shape: {
          type: "strut",
          radius: FOOD_STALK.radius,
          from: top,
          to: { ...top, offset: { y: FOOD_STALK.length } },
        },
        color: "#5a3d22",
        density: 0.5,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "flesh", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "flesh",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
      },
      {
        id: "bite",
        kind: "surface",
        direction: "normal",
        at: {
          part: "flesh",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
  };
}

/** The `-X` end of a part, the place brought to the mouth. */
function declareBite(
  part: string,
  align: NonNullable<IAutoMovieModelAnchor["align"]>,
): Site {
  return {
    id: "bite",
    kind: "surface",
    direction: "along",
    at: {
      part,
      align,
      axes: "model",
      facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
  };
}
