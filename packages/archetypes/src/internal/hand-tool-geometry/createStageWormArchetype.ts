import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";


import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import type { ILongImplementDrawPrepareResult } from "./ILongImplementDrawPrepareResult";
import { buildWormFieldImplement } from "./buildWormFieldImplement";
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
  }: ILongImplementDrawPrepareResult<"worm", AutoMovieArchetypeStageWorm.Affordance> =
    prepareLongImplementDraw<"worm", AutoMovieArchetypeStageWorm.Affordance>(
      "worm",
      params,
      seed,
    );
  buildWormFieldImplement(
    builder,
    d.length,
    d.shaftDiameter / 2,
    d.mass,
  );
  return builder.build(d.mass);
}
