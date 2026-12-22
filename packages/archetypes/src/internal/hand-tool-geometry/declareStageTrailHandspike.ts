import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageTrailHandspike } from "../../models/props/equipment/AutoMovieArchetypeStageTrailHandspike";
import { FIELD_IMPLEMENTS_HANDSPIKE } from "./FIELD_IMPLEMENTS_HANDSPIKE";
import type { IStageImplementRod } from "./IStageImplementRod";
import { declareStageFieldImplement } from "./declareStageFieldImplement";

/** A hickory lever that widens over its conical foot and narrows to its upper end. */
export function declareStageTrailHandspike(
  params: AutoMovieArchetypeStageTrailHandspike.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  LongImplementDrawDimension
> {
  const length = { dimension: "length" } as const;
  const mass = { dimension: "mass" } as const;
  const { conical, lower, largest, upper } = FIELD_IMPLEMENTS_HANDSPIKE;
  const lever: IStageImplementRod = {
    id: "lever",
    color: "#b98d5b",
    radius: largest / 2,
    top: upper / 2,
    height: { operator: "-", left: length, right: conical },
  };
  return declareStageFieldImplement({
    id: params.id,
    location: params.location,
    name: "trailHandspike",
    draw,
    rods: [
      {
        id: "foot",
        color: "#b98d5b",
        radius: lower / 2,
        top: largest / 2,
        height: conical,
      },
      lever,
    ],
    held: lever,
    face: "normal",
    mass,
  });
}
