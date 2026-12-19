import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageTrailHandspike } from "../../models/props/equipment/AutoMovieArchetypeStageTrailHandspike";
import { combine } from "../model-laws/combine";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "./FIELD_IMPLEMENTS_HANDSPIKE";
import type { IStageImplementRod } from "./IStageImplementRod";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/** A hickory lever, its two tapers drawn as rods of their mean diameters. */
export function declareStageTrailHandspike(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageTrailHandspike.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  AutoMovieArchetypeStageTrailHandspike.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageTrailHandspike.Dimension, number>
  >;
  const { mass } = values;
  const { conical, lower, largest, upper } = FIELD_IMPLEMENTS_HANDSPIKE;
  const lever: IStageImplementRod = {
    id: "lever",
    color: "#b98d5b",
    radius: combine([0.25, largest], [0.25, upper]),
    height: AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 1, powers: { length: 1 } }, { factor: -conical }] },
      values,
    ),
  };
  return declareStageFieldImplement({
    id,
    name: "trailHandspike",
    dimensions,
    rods: [
      {
        id: "foot",
        color: "#b98d5b",
        radius: combine([0.25, lower], [0.25, largest]),
        height: conical,
      },
      lever,
    ],
    held: lever,
    face: "normal",
    mass,
  });
}
