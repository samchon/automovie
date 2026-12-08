import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeStageAtlatl } from "../../props/AutoMovieArchetypeStageAtlatl";
import { atlatlThrowers } from "../handheld-accessories/atlatlThrowers";
import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import type { ILongImplementDrawPrepareResult } from "./ILongImplementDrawPrepareResult";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

/** Inert atlatl prop with its original display grip and end locator. */
export function createStageAtlatlArchetype(
  params: Pick<
    ILongImplementDrawParams,
    "id" | "length" | "width" | "spurSetback" | "gripSetback" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageAtlatl.Affordance,
  AutoMovieArchetypeStageAtlatl.Dimension
> {
  const {
    builder,
    d,
  }: ILongImplementDrawPrepareResult<"atlatl", AutoMovieArchetypeStageAtlatl.Affordance> =
    prepareLongImplementDraw<"atlatl", AutoMovieArchetypeStageAtlatl.Affordance>(
      "atlatl",
      params,
      seed,
    );
  atlatlThrowers(builder, d);
  return builder.build(d.mass);
}
