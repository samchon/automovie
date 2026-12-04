import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { type IParams, prepare } from "./LongImplementDraw";

import { atlatl } from "../handheld-accessories/Throwers";

import { AutoMovieArchetypeStageAtlatl } from "../../props/AutoMovieArchetypeStageAtlatl";

/** Inert atlatl prop with its original display grip and end locator. */
export function createStageAtlatlArchetype(
  params: Pick<
    IParams,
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
    typeof prepare<AutoMovieArchetypeStageAtlatl.Affordance>
  > = prepare<AutoMovieArchetypeStageAtlatl.Affordance>(
    "atlatl",
    params,
    seed,
  );
  atlatl(builder, d);
  return builder.build(d.mass!);
}
