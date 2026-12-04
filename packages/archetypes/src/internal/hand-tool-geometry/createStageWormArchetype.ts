import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { FIELD_IMPLEMENTS } from "../../props/constants/FIELD_IMPLEMENTS";

import { type IParams, prepare } from "./LongImplementDraw";

import { AutoMovieArchetypeStageWorm } from "../../props/AutoMovieArchetypeStageWorm";

/** Inert worm display prop with a shaft hold and an end marker. */
export function createStageWormArchetype(
  params: Pick<
    IParams,
    "id" | "length" | "shaftDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageWorm.Affordance,
  AutoMovieArchetypeStageWorm.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepare<AutoMovieArchetypeStageWorm.Affordance>
  > = prepare<AutoMovieArchetypeStageWorm.Affordance>(
    "worm",
    params,
    seed,
  );
  FIELD_IMPLEMENTS.build(
    builder,
    "worm",
    d.length!,
    d.shaftDiameter! / 2,
    d.mass!,
  );
  return builder.build(d.mass!);
}
