import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCanoePaddle } from "../../vehicles/water/AutoMovieArchetypeCanoePaddle";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { CANOE_PADDLE_BANDS } from "./CANOE_PADDLE_BANDS";
import { CANOE_PADDLE_UNITS } from "./CANOE_PADDLE_UNITS";
import { declarePaddleBlade } from "./declarePaddleBlade";

/** A single-blade wooden canoe paddle with a transverse T-grip. */
export function createCanoePaddleArchetype(
  params: AutoMovieArchetypeCanoePaddle.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCanoePaddle.Affordance,
  AutoMovieArchetypeCanoePaddle.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "canoePaddle",
    units: CANOE_PADDLE_UNITS,
    seed,
    fixed: params,
    bands: CANOE_PADDLE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCanoePaddle(dimensions.value, params.id),
  );
}

function declareCanoePaddle(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCanoePaddle.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCanoePaddle.Affordance,
  AutoMovieArchetypeCanoePaddle.Dimension
> {
  const d = dimensions.values as Readonly<
    Record<AutoMovieArchetypeCanoePaddle.Dimension, number>
  >;
  const wood: string = "#b7854d";
  const shaft: number = 0.0155;
  const grip = { radius: 0.017, length: 0.11 };
  const tip: number = sumArchetypeTerms([-0.5, d.length]);
  const shoulder: number = sumArchetypeTerms([1, tip], [1, d.bladeLength]);
  const top: number = sumArchetypeTerms([0.5, d.length], [-grip.radius]);
  return {
    id,
    name: "canoe paddle",
    dimensions,
    parts: [
      {
        id: "shaft",
        shape: {
          type: "strut",
          radius: shaft,
          from: { part: null, offset: { x: shoulder } },
          to: { part: null, offset: { x: top } },
        },
        color: wood,
      },
      {
        id: "top-grip",
        shape: {
          type: "strut",
          radius: grip.radius,
          from: { part: null, offset: { x: top, z: -grip.length / 2 } },
          to: { part: null, offset: { x: top, z: grip.length / 2 } },
        },
        color: "#5d3c25",
      },
      ...declarePaddleBlade({
        id: "blade",
        shoulder,
        direction: -1,
        length: d.bladeLength,
        width: d.bladeWidth,
        ridge: 0.003,
        color: wood,
      }),
    ],
    sites: [
      {
        id: "shaftGrip",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: { x: sumArchetypeTerms([1, shoulder], [0.24]) } },
        grip: "power",
        aperture: 2 * shaft,
        length: 0.14,
      },
      {
        id: "topGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { x: top },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 2 * grip.radius,
        length: grip.length,
      },
      {
        id: "bladeTip",
        kind: "surface",
        at: {
          part: null,
          offset: { x: tip },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: sumArchetypeTerms([0.66, d.bladeWidth]),
        depth: 0.009,
      },
    ],
    physics: { mass: d.mass, material: "wood" },
  };
}
