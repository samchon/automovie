import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { FOOD_BANDS } from "./FOOD_BANDS";
import { FOOD_KNUCKLE } from "./FOOD_KNUCKLE";
import { FOOD_MODELS } from "./FOOD_MODELS";
import { FOOD_NAMES } from "./FOOD_NAMES";
import { FOOD_STALK } from "./FOOD_STALK";
import { FOOD_UNITS } from "./FOOD_UNITS";

type Site = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelSite<AutoMovieArchetypeFood.Affordance>,
  AutoMovieArchetypeFood.Dimension
>;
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
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFood.Affordance,
  AutoMovieArchetypeFood.Dimension
> {
  const draw = drawFood(params, seed);
  const { kind } = params;
  const forms = {
    bread: declareBread,
    apple: declareApple,
    drumstick: declareDrumstick,
  };
  if (!Object.hasOwn(forms, kind))
    return {
      type: "model",
      location: params.location,
      id: params.id ?? String(kind),
      name: String(kind),
      draw,
      parts: [],
      physics: { mass: { dimension: "mass" }, material: "food" },
    };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: FOOD_NAMES[kind],
    draw,
    ...forms[kind](),
    physics: { mass: { dimension: "mass" }, material: "food" },
  };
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
            limits: {
              length: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Measured loaf length",
              },
              width: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Measured loaf width",
              },
              height: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Measured loaf height",
              },
              mass: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "kg",
                source: "Measured loaf mass",
              },
              tearTravel: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Staged distance between the torn halves",
              },
            },
            ...(params.model !== undefined
              ? { choices: { model: { value: params.model, options: {} } } }
              : {}),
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
            limits: {
              length: {
                required: true,
                minimum: FOOD_KNUCKLE.length,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Measured drumstick length beyond its bare knuckle",
              },
              diameter: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Measured drumstick meat diameter",
              },
            },
            ...(params.model !== undefined
              ? { choices: { model: { value: params.model, options: {} } } }
              : {}),
          },
        },
      },
    },
  };
}

/** Two halves meeting at the middle: one held, the other drawn away along X. */
function declareBread(): Form {
  const from = {
    out: { x: 0, y: 1, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  const half = {
    operator: "*",
    left: 0.5,
    right: { dimension: "length" },
  } as const;
  const height = { dimension: "height" } as const;
  return {
    parts: ["half", "torn"].map(
      (
        id,
      ): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelElement,
        AutoMovieArchetypeFood.Dimension
      > => ({
        id,
        shape: {
          type: "box",
          width: half,
          height,
          depth: { dimension: "width" },
        },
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
        travel: { dimension: "tearTravel" },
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
function declareDrumstick(): Form {
  const radius = {
    operator: "*",
    left: 0.5,
    right: { dimension: "diameter" },
  } as const;
  const tail = {
    operator: "*",
    left: -0.5,
    right: { dimension: "length" },
  } as const;
  const shoulder = {
    operator: "-",
    left: { operator: "*", left: 0.5, right: { dimension: "length" } },
    right: FOOD_KNUCKLE.length,
  } as const;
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
          radius: 0.5 * FOOD_KNUCKLE.diameter,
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
function declareApple(): Form {
  const diameter = { dimension: "diameter" } as const;
  const top = { part: "flesh", align: { y: "max" } } as const;
  return {
    parts: [
      {
        id: "flesh",
        shape: {
          type: "sphere",
          radius: { operator: "*", left: 0.5, right: diameter },
        },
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
