import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeFood } from "../../models/props/household/AutoMovieArchetypeFood";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { touching } from "../contact-surfaces/touching";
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

/**
 * An apple is one of USDA's four portion sizes whole or, given a `diameter`
 * without a model, the author's own.
 */
function drawFood(
  params: AutoMovieArchetypeFood.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeFood.Dimension,
  { kind: AutoMovieArchetypeFood.Kind }
> {
  const own = params.model === undefined && params.diameter !== undefined;
  return {
    family: "food",
    units: FOOD_UNITS,
    seed,
    fixed: {
      ...(params.kind === "apple"
        ? {
            stalkLength: FOOD_STALK.length,
            stalkDiameter: 2 * FOOD_STALK.radius,
          }
        : {}),
      ...(params.kind === "drumstick"
        ? {
            knuckleLength: FOOD_KNUCKLE.length,
            knuckleDiameter: FOOD_KNUCKLE.diameter,
          }
        : {}),
      ...params,
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          bread: {
            bands: FOOD_BANDS.bread,
            limits: {
              length: authoredLimit("m", "Measured loaf length"),
              width: authoredLimit("m", "Measured loaf width"),
              height: authoredLimit("m", "Measured loaf height"),
              mass: authoredLimit("kg", "Measured loaf mass"),
              tearTravel: authoredLimit(
                "m",
                "Staged distance between the torn halves",
              ),
            },
            ...(params.model !== undefined
              ? { choices: { model: { value: params.model, options: {} } } }
              : {}),
          },
          apple: {
            bands: FOOD_BANDS.apple,
            limits: {
              stalkLength: authoredLimit("m", "Length of the apple's stalk"),
              stalkDiameter: {
                ...authoredLimit("m", "The stalk is thinner than the apple"),
                maximum: "diameter",
              },
              ...(own
                ? {
                    diameter: authoredLimit("m", "Measured apple diameter"),
                    mass: authoredLimit("kg", "Measured apple mass"),
                  }
                : {}),
            },
            choices: own ? undefined : {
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
            // The cited mass stands in until the author weighs the drumstick.
            bands: params.mass === undefined ? FOOD_BANDS.drumstick : {},
            limits: {
              ...(params.mass === undefined
                ? {}
                : { mass: authoredLimit("kg", "Measured drumstick mass") }),
              knuckleLength: authoredLimit("m", "Length of the bare knuckle"),
              knuckleDiameter: {
                ...authoredLimit("m", "The bare knuckle is thinner than the meat"),
                maximum: "diameter",
              },
              length: {
                ...authoredLimit(
                  "m",
                  "Measured drumstick length beyond its bare knuckle",
                ),
                minimum: "knuckleLength",
              },
              diameter: authoredLimit("m", "Measured drumstick meat diameter"),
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

/**
 * Two halves meeting at the middle: one held, the other drawn away along X.
 *
 * @todo Waits for the engine to tear a body open by a pull. Then the loaf is one
 *   part whose crumb gives way at the hands, in place of two halves and a slider.
 */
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
    sites: touching([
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
    ]),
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
    right: { dimension: "knuckleLength" },
  } as const;
  const bone = { dimension: "knuckleDiameter" } as const;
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
          radius: { operator: "*", left: 0.5, right: bone },
          from: end,
          to: { ...end, offset: { y: { dimension: "knuckleLength" } } },
        },
        color: "#ece3d0",
      },
    ],
    sites: touching([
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
        aperture: bone,
        length: { dimension: "knuckleLength" },
      },
      declareBite("meat", { y: "min" }),
    ]),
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
          radius: {
            operator: "*",
            left: 0.5,
            right: { dimension: "stalkDiameter" },
          },
          from: top,
          to: { ...top, offset: { y: { dimension: "stalkLength" } } },
        },
        color: "#5a3d22",
        // Authored, against the other parts: a dry stalk beside the flesh.
        density: 0.5,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "flesh", align: { y: "min" } } },
    ],
    sites: touching([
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
    ]),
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
