import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { FIELD_IMPLEMENTS } from "../../props/constants/FIELD_IMPLEMENTS";

import { type IParams, prepare } from "./LongImplementDraw";

import { AutoMovieArchetypeStageTrailHandspike } from "../../props/AutoMovieArchetypeStageTrailHandspike";

/** Inert handspike display prop with a shaft hold and an end marker. */
export function createStageTrailHandspikeArchetype(
  params: Pick<IParams, "id" | "length" | "mass"> = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageTrailHandspike.Affordance,
  AutoMovieArchetypeStageTrailHandspike.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepare<AutoMovieArchetypeStageTrailHandspike.Affordance>
  > =
    prepare<AutoMovieArchetypeStageTrailHandspike.Affordance>(
      "trailHandspike",
      params,
      seed,
    );
  FIELD_IMPLEMENTS.build(
    builder,
    "trailHandspike",
    d.length!,
    d.shaftDiameter! / 2,
    d.mass!,
  );
  return builder.build(d.mass!);
}
