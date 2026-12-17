import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageTrailHandspike } from "../../props/equipment/AutoMovieArchetypeStageTrailHandspike";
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
  const { length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageTrailHandspike.Dimension, number>
  >;
  const { conical, lower, largest, upper } = FIELD_IMPLEMENTS_HANDSPIKE;
  const lever: IStageImplementRod = {
    id: "lever",
    color: "#b98d5b",
    radius: (largest + upper) / 4,
    height: length - conical,
  };
  return declareStageFieldImplement({
    id,
    name: "trailHandspike",
    dimensions,
    rods: [
      {
        id: "foot",
        color: "#b98d5b",
        radius: (lower + largest) / 4,
        height: conical,
      },
      lever,
    ],
    held: lever,
    face: "normal",
    mass,
  });
}
