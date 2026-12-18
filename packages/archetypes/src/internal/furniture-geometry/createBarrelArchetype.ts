import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBarrel } from "../../models/furniture/AutoMovieArchetypeBarrel";
import { BARREL_BANDS } from "./BARREL_BANDS";
import { BARREL_DRUMS } from "./BARREL_DRUMS";
import { BARREL_UNITS } from "./BARREL_UNITS";

interface IChoices {
  kind: AutoMovieArchetypeBarrel.Kind;
  model?: AutoMovieArchetypeBarrel.Drum;
}

/** An upright empty barrel with its axis along model `+Y`. */
export function createBarrelArchetype(
  params: AutoMovieArchetypeBarrel.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBarrel.Affordance,
  AutoMovieArchetypeBarrel.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(drawBarrel(params, seed));
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBarrel(dimensions.value, params.id),
  );
}

function drawBarrel(
  params: AutoMovieArchetypeBarrel.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeBarrel.Dimension, IChoices> {
  return {
    family: "barrel",
    units: BARREL_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          steelDrum: {
            bands: BARREL_BANDS.steelDrum,
            choices: {
              model: {
                value: params.model,
                options: {
                  DWG20459: { figures: BARREL_DRUMS.steelDrum!.DWG20459 },
                  DWG20443: { figures: BARREL_DRUMS.steelDrum!.DWG20443 },
                },
              },
            },
          },
          keg: {
            bands: BARREL_BANDS.keg,
            choices: { model: { value: params.model, options: {} } },
          },
        },
      },
    },
  };
}

function declareBarrel(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBarrel.Dimension,
    IChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarrel.Affordance,
  AutoMovieArchetypeBarrel.Dimension
> {
  const { diameter, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBarrel.Dimension, number>
  >;
  const kind: AutoMovieArchetypeBarrel.Kind = dimensions.choices.kind;
  const radius: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { diameter: 1 } }] },
    { diameter },
  );
  return {
    id,
    name: kind === "keg" ? "keg" : "steel drum",
    dimensions,
    parts: [
      {
        id: kind,
        shape: { type: "cylinder", radius, height },
        color: kind === "keg" ? "#b9bec4" : "#4a6b8a",
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: kind, align: { y: "min" } } },
    ],
    sites: [
      ...(
        [
          ["left", "max", 1],
          ["right", "min", -1],
        ] as const
      ).map(
        ([
          side,
          end,
          out,
        ]): IAutoMovieModelSite<AutoMovieArchetypeBarrel.Affordance> => ({
          id: side,
          kind: "handle",
          symmetry: "none",
          at: {
            part: kind,
            align: { x: end, y: "max" },
            facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "two-hand",
        }),
      ),
      {
        id: "top",
        kind: "stack-top",
        at: { part: kind, align: { y: "max" } },
      },
    ],
    physics: { mass, material: "steel", rests: "steel" },
  };
}
