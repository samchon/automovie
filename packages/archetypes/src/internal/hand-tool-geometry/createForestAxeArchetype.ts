import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildForestAxe } from "./buildForestAxe";

import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import type { ILongImplementDrawPrepareResult } from "./ILongImplementDrawPrepareResult";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

import { AutoMovieArchetypeForestAxe } from "../../props/AutoMovieArchetypeForestAxe";

/** Forest axe with a shaft hold and a head-face marker. */
export function createForestAxeArchetype(
  params: Pick<
    ILongImplementDrawParams,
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
  }: ILongImplementDrawPrepareResult<"forestAxe", AutoMovieArchetypeForestAxe.Affordance> =
    prepareLongImplementDraw<"forestAxe", AutoMovieArchetypeForestAxe.Affordance>(
    "forestAxe",
    params,
    seed,
  );
  buildForestAxe(builder, d);
  return builder.build(d.mass);
}
