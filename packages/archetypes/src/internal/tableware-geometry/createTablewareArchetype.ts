import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTableware } from "../../models/props/household/AutoMovieArchetypeTableware";
import { TABLEWARE_BANDS } from "./TABLEWARE_BANDS";
import { TABLEWARE_MODELS } from "./TABLEWARE_MODELS";
import { TABLEWARE_UNITS } from "./TABLEWARE_UNITS";

interface IChoices {
  kind: AutoMovieArchetypeTableware.Kind;
  model?: AutoMovieArchetypeTableware.Model;
}

const RIMS = [
  { id: "leftRim", edge: "max", along: 1 },
  { id: "rightRim", edge: "min", along: -1 },
] as const;

/** A level ceramic plate, platter or saucer. */
export function createTablewareArchetype(
  params: AutoMovieArchetypeTableware.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTableware.Affordance,
  AutoMovieArchetypeTableware.Dimension
> {
  const { kind, location, id } = params;
  const platter: boolean = kind === "platter";
  const diameter = { dimension: "diameter" } as const;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const radius = { operator: "*", left: 0.5, right: diameter } as const;
  return {
    type: "model",
    location,
    id: id ?? "tableware",
    name: kind,
    draw: drawTableware(params, seed),
    parts: [
      {
        id: "plate",
        shape: platter
          ? { type: "box", width: length, height, depth: width }
          : { type: "cylinder", radius, height },
        color: "#f2efe8",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "plate", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "top",
        kind: "stack-top",
        at: { part: "plate", align: { y: "max" } },
      },
      ...RIMS.map((rim) => ({
        id: rim.id,
        kind: "handle" as const,
        symmetry: "half" as const,
        at: {
          part: "plate",
          align: { x: rim.edge },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 0, y: 0, z: rim.along },
          },
        },
        grip: "precision" as const,
        aperture: height,
      })),
      {
        id: "underside",
        kind: "surface",
        at: {
          part: "plate",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: platter ? length : diameter,
        depth: platter ? width : diameter,
      },
    ],
    physics: { mass, material: "ceramic" },
  };
}

function drawTableware(
  params: AutoMovieArchetypeTableware.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeTableware.Dimension, IChoices> {
  const { kind, model, id: _id, location: _location, ...fixed } = params;
  const option = (
    of: AutoMovieArchetypeTableware.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeTableware.Dimension> => {
    const entries = Object.entries<AutoMovieArchetypeTableware.Figures>(
      TABLEWARE_MODELS[of] ?? {},
    );
    return {
      bands: TABLEWARE_BANDS[of],
      ...(entries.length === 0
        ? {}
        : {
            choices: {
              model: {
                value: model,
                options: Object.fromEntries(
                  entries.map(([name, figures]) => [name, { figures }]),
                ),
              },
            },
          }),
    };
  };
  return {
    family: "tableware",
    units: TABLEWARE_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: {
          plate: option("plate"),
          platter: option("platter"),
          saucer: option("saucer"),
        },
      },
    },
  };
}
