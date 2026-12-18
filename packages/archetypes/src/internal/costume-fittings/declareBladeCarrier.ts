import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageBladeCarrier } from "../../models/weapons/AutoMovieArchetypeStageBladeCarrier";
import { FACING_WEARER } from "./FACING_WEARER";
import { HOLSTER_THROAT } from "./HOLSTER_THROAT";
import { HOLSTER_THROAT_LIP } from "./HOLSTER_THROAT_LIP";

/**
 * A scabbard or a sheath standing on its tip at the origin, its body under the
 * lipped metal throat that holds the mouth and the hanger.
 */
export function declareBladeCarrier(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageBladeCarrier.Dimension,
    object
  >,
  kind: AutoMovieArchetypeStageBladeCarrier.Kind,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBladeCarrier.Affordance,
  AutoMovieArchetypeStageBladeCarrier.Dimension
> {
  const { length, width, thickness, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageBladeCarrier.Dimension, number>
  >;
  // The body takes the length below the throat, and the throat's lip stands out
  // past the body's width and thickness.
  const body: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { length: 1 } },
        { factor: -HOLSTER_THROAT },
      ],
    },
    { length },
  );
  const lipped = {
    width: AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { thickness: 1 } },
          { factor: HOLSTER_THROAT_LIP },
        ],
      },
      { thickness },
    ),
    depth: AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: 1, powers: { width: 1 } },
          { factor: HOLSTER_THROAT_LIP },
        ],
      },
      { width },
    ),
  };
  return {
    id,
    name: kind,
    dimensions,
    parts: [
      {
        id: "body",
        color: "#4a3426",
        shape: {
          type: "box",
          width: thickness,
          height: body,
          depth: width,
        },
      },
      {
        id: "throat",
        color: "#8a8d91",
        shape: {
          type: "box",
          width: lipped.width,
          height: HOLSTER_THROAT,
          depth: lipped.depth,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "body", align: { y: "min" } } },
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "throat", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "mouth",
        kind: "socket",
        at: { part: "throat", align: { y: "max" } },
      },
      {
        id: "belt",
        kind: "hook",
        at: { part: "throat", align: { x: "min" }, facing: FACING_WEARER },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
