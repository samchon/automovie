import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeKayakPaddle } from "../../vehicles/water/AutoMovieArchetypeKayakPaddle";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { KAYAK_PADDLE_BANDS } from "./KAYAK_PADDLE_BANDS";
import { KAYAK_PADDLE_UNITS } from "./KAYAK_PADDLE_UNITS";
import { declarePaddleBlade } from "./declarePaddleBlade";

/** A straight kayak paddle with two non-feathered blades. */
export function createKayakPaddleArchetype(
  params: AutoMovieArchetypeKayakPaddle.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeKayakPaddle.Affordance,
  AutoMovieArchetypeKayakPaddle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "kayakPaddle",
    units: KAYAK_PADDLE_UNITS,
    seed,
    fixed: params,
    bands: KAYAK_PADDLE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareKayakPaddle(dimensions.value, params.id),
  );
}

function declareKayakPaddle(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeKayakPaddle.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeKayakPaddle.Affordance,
  AutoMovieArchetypeKayakPaddle.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeKayakPaddle.Dimension, number>
  >;
  // The shaft's 29 mm diameter is authored.
  const diameter: number = 0.029;
  const shoulder: number = sumArchetypeTerms(
    [0.5, d.length],
    [-1, d.bladeLength],
  );
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    id,
    name: "kayak paddle",
    dimensions,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: diameter / 2,
          from: { part: null, offset: { x: sumArchetypeTerms([-1, shoulder]) } },
          to: { part: null, offset: { x: shoulder } },
        },
        color: "#353b40",
      },
      ...sides.flatMap(([side, sign]) =>
        declarePaddleBlade({
          id: `${side}-blade`,
          shoulder: sumArchetypeTerms([sign, shoulder]),
          direction: sign,
          length: d.bladeLength,
          width: d.bladeWidth,
          ridge: 0.011,
          color: "#e3af2b",
        }),
      ),
    ],
    sites: sides.flatMap(
      ([
        side,
        sign,
      ]): IAutoMovieModelSite<AutoMovieArchetypeKayakPaddle.Affordance>[] => [
        {
          id: `${side}Grip`,
          kind: "handle",
          symmetry: "round",
          at: {
            part: null,
            offset: { x: sign * 0.27 },
            facing: {
              out: { x: 0, y: 1, z: 0 },
              along: { x: -sign, y: 0, z: 0 },
            },
          },
          grip: "power",
          aperture: diameter,
          length: 0.15,
        },
        {
          id: `${side}Tip`,
          kind: "surface",
          at: {
            part: null,
            offset: { x: sumArchetypeTerms([0.5 * sign, d.length]) },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          width: sumArchetypeTerms([0.66, d.bladeWidth]),
          depth: 0.009,
        },
      ],
    ),
    physics: { mass: d.mass, material: "composite", acoustic: "plastic" },
  };
}
