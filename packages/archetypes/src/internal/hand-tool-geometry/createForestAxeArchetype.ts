import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeForestAxe } from "../../props/AutoMovieArchetypeForestAxe";
import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import type { ILongImplementDrawPrepareResult } from "./ILongImplementDrawPrepareResult";
import { buildForestAxe } from "./buildForestAxe";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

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
