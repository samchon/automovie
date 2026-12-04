import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { type IParams, prepare } from "./LongImplementDraw";

import { sling } from "../handheld-accessories/Throwers";

import { AutoMovieArchetypeStageSling } from "../../props/AutoMovieArchetypeStageSling";

/** Inert sling prop with its original display pouch and hand contacts. */
export function createStageSlingArchetype(
  params: Pick<
    IParams,
    "id" | "length" | "shaftDiameter" | "pouchLength" | "pouchWidth" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageSling.Affordance,
  AutoMovieArchetypeStageSling.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepare<AutoMovieArchetypeStageSling.Affordance>
  > = prepare<AutoMovieArchetypeStageSling.Affordance>(
    "sling",
    params,
    seed,
  );
  sling(builder, d);
  return builder.build(d.mass!);
}
