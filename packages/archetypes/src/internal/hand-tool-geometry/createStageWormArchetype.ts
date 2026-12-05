import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";


import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { buildFieldImplement } from "./buildFieldImplement";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

import { AutoMovieArchetypeStageWorm } from "../../props/AutoMovieArchetypeStageWorm";

/** Inert worm display prop with a shaft hold and an end marker. */
export function createStageWormArchetype(
  params: Pick<
    ILongImplementDrawParams,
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
    typeof prepareLongImplementDraw<AutoMovieArchetypeStageWorm.Affordance>
  > = prepareLongImplementDraw<AutoMovieArchetypeStageWorm.Affordance>(
    "worm",
    params,
    seed,
  );
  buildFieldImplement(
    builder,
    "worm",
    d.length!,
    d.shaftDiameter! / 2,
    d.mass!,
  );
  return builder.build(d.mass!);
}
