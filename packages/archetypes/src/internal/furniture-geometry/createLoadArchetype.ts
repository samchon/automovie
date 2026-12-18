import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLoad } from "../../models/furniture/AutoMovieArchetypeLoad";
import { LOAD_BANDS } from "./LOAD_BANDS";
import { LOAD_UNITS } from "./LOAD_UNITS";

interface IChoices {
  kind: AutoMovieArchetypeLoad.Kind;
}

/** A floor-standing crate or sack with its length along X. */
export function createLoadArchetype(
  params: AutoMovieArchetypeLoad.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLoad.Affordance,
  AutoMovieArchetypeLoad.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(drawLoad(params, seed));
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareLoad(dimensions.value, params.id));
}

function drawLoad(
  params: AutoMovieArchetypeLoad.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeLoad.Dimension, IChoices> {
  return {
    family: "load",
    units: LOAD_UNITS,
    seed,
    fixed: { ...params, load: params.load ?? 0 },
    choices: {
      kind: {
        value: params.kind,
        options: {
          crate: { bands: LOAD_BANDS.crate },
          sack: { bands: LOAD_BANDS.sack },
        },
      },
    },
  };
}

function declareLoad(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeLoad.Dimension,
    IChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLoad.Affordance,
  AutoMovieArchetypeLoad.Dimension
> {
  const { length, height, depth, mass, load } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeLoad.Dimension, number>
  >;
  const kind: AutoMovieArchetypeLoad.Kind = dimensions.choices.kind;
  const crate: boolean = kind === "crate";
  const gross: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { mass: 1 } },
        { factor: 1, powers: { load: 1 } },
      ],
    },
    { mass, load },
  );
  return {
    id,
    name: kind,
    dimensions,
    parts: [
      {
        id: kind,
        shape: { type: "box", width: length, height, depth },
        color: crate ? "#8a8f96" : "#c9bfa5",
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
        ]): IAutoMovieModelSite<AutoMovieArchetypeLoad.Affordance> => ({
          id: side,
          kind: "handle",
          symmetry: "none",
          // A crate's grip hole lies under its top lip. A sack is held at half its thickness.
          at: {
            part: kind,
            align: { x: end, y: crate ? "max" : "center" },
            offset: { y: crate ? -0.03 : 0 },
            facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "two-hand",
          length: crate ? 0.12 : depth,
        }),
      ),
      {
        id: "top",
        kind: "stack-top",
        at: { part: kind, align: { y: "max" } },
      },
    ],
    physics: {
      mass: gross,
      material: "composite",
      acoustic: crate ? "wood" : "soft",
    },
  };
}
