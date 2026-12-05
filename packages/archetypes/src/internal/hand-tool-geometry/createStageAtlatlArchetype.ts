import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

import { atlatlThrowers } from "../handheld-accessories/atlatlThrowers";

import { AutoMovieArchetypeStageAtlatl } from "../../props/AutoMovieArchetypeStageAtlatl";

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
  }: ReturnType<
    typeof prepareLongImplementDraw<AutoMovieArchetypeStageAtlatl.Affordance>
  > = prepareLongImplementDraw<AutoMovieArchetypeStageAtlatl.Affordance>(
    "atlatl",
    params,
    seed,
  );
  atlatlThrowers(builder, d);
  return builder.build(d.mass!);
}
