import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTableware.Affordance,
  AutoMovieArchetypeTableware.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawTableware(params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { kind } = dimensions.value.choices;
  const d = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeTableware.Dimension, number>
  >;
  const platter: boolean = kind === "platter";
  return AutoMovieArchetype.compile({
    id: params.id,
    name: kind,
    dimensions: dimensions.value,
    parts: [
      {
        id: "plate",
        shape: platter
          ? { type: "box", width: d.length, height: d.height, depth: d.width }
          : {
              type: "cylinder",
              radius: AutoMovieCoreModelCompiler.derive(
                { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
                { diameter: d.diameter },
              ),
              height: d.height,
            },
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
      ...RIMS.map(
        (rim): IAutoMovieModelSite<AutoMovieArchetypeTableware.Affordance> => ({
          id: rim.id,
          kind: "handle",
          symmetry: "half",
          at: {
            part: "plate",
            align: { x: rim.edge },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: 0, y: 0, z: rim.along },
            },
          },
          grip: "precision",
          aperture: d.height,
        }),
      ),
      {
        id: "underside",
        kind: "surface",
        at: {
          part: "plate",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: platter ? d.length : d.diameter,
        depth: platter ? d.width : d.diameter,
      },
    ],
    physics: { mass: d.mass, material: "ceramic" },
  });
}

function drawTableware(
  params: AutoMovieArchetypeTableware.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeTableware.Dimension, IChoices> {
  const option = (
    kind: AutoMovieArchetypeTableware.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeTableware.Dimension> => ({
    bands: TABLEWARE_BANDS[kind],
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries<AutoMovieArchetypeTableware.Figures>(
            TABLEWARE_MODELS[kind] ?? {},
          ).map(
            ([model, figures]) => [model, { figures }],
          ),
        ),
      },
    },
  });
  return {
    family: "tableware",
    units: TABLEWARE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          plate: option("plate"),
          platter: option("platter"),
          saucer: option("saucer"),
        },
      },
    },
  };
}
