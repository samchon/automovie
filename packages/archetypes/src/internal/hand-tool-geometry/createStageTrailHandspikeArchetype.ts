import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";


import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { buildFieldImplement } from "./buildFieldImplement";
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
  }: ReturnType<
    typeof prepareLongImplementDraw<AutoMovieArchetypeStageTrailHandspike.Affordance>
  > =
    prepareLongImplementDraw<AutoMovieArchetypeStageTrailHandspike.Affordance>(
      "trailHandspike",
      params,
      seed,
    );
  buildFieldImplement(
    builder,
    "trailHandspike",
    d.length!,
    d.shaftDiameter! / 2,
    d.mass!,
  );
  return builder.build(d.mass!);
}
