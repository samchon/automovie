import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";


import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import type { ILongImplementDrawPrepareResult } from "./ILongImplementDrawPrepareResult";
import { buildTrailHandspikeFieldImplement } from "./buildTrailHandspikeFieldImplement";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

import { AutoMovieArchetypeStageTrailHandspike } from "../../props/AutoMovieArchetypeStageTrailHandspike";

/** Inert handspike display prop with a shaft hold and an end marker. */
export function createStageTrailHandspikeArchetype(
  params: Pick<ILongImplementDrawParams, "id" | "length" | "mass"> = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  AutoMovieArchetypeStageTrailHandspike.Dimension
> {
  const {
    builder,
    d,
  }: ILongImplementDrawPrepareResult<"trailHandspike", AutoMovieArchetypeStageTrailHandspike.Affordance> =
    prepareLongImplementDraw<"trailHandspike", AutoMovieArchetypeStageTrailHandspike.Affordance>(
      "trailHandspike",
      params,
      seed,
    );
  buildTrailHandspikeFieldImplement(builder, d.length);
  return builder.build(d.mass);
}
