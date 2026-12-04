import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { build } from "./ForestAxe";

import { type IParams, prepare } from "./LongImplementDraw";

import { AutoMovieArchetypeForestAxe } from "../../props/AutoMovieArchetypeForestAxe";

/** Forest axe with a shaft hold and a head-face marker. */
export function createForestAxeArchetype(
  params: Pick<
    IParams,
    "id" | "length" | "edge" | "headLength" | "headMass" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeForestAxe.Affordance,
  AutoMovieArchetypeForestAxe.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepare<AutoMovieArchetypeForestAxe.Affordance>
  > = prepare<AutoMovieArchetypeForestAxe.Affordance>(
    "forestAxe",
    params,
    seed,
  );
  build(builder, d);
  return builder.build(d.mass!);
}
