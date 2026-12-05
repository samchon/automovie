import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

import { slingThrowers } from "../handheld-accessories/slingThrowers";

import { AutoMovieArchetypeStageSling } from "../../props/AutoMovieArchetypeStageSling";

/** Inert sling prop with its original display pouch and hand contacts. */
export function createStageSlingArchetype(
  params: Pick<
    ILongImplementDrawParams,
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
    typeof prepareLongImplementDraw<AutoMovieArchetypeStageSling.Affordance>
  > = prepareLongImplementDraw<AutoMovieArchetypeStageSling.Affordance>(
    "sling",
    params,
    seed,
  );
  slingThrowers(builder, d);
  return builder.build(d.mass!);
}
