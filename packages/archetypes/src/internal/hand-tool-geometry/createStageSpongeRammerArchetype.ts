import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { FIELD_IMPLEMENTS } from "../../props/constants/FIELD_IMPLEMENTS";

import { type IParams, prepare } from "./LongImplementDraw";

import { AutoMovieArchetypeStageSpongeRammer } from "../../props/AutoMovieArchetypeStageSpongeRammer";

/** Inert sponge-and-rammer prop with visible end markers and a shaft hold. */
export function createStageSpongeRammerArchetype(
  params: Pick<
    IParams,
    "id" | "length" | "shaftDiameter" | "mass"
  > = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStageSpongeRammer.Affordance,
  AutoMovieArchetypeStageSpongeRammer.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof prepare<AutoMovieArchetypeStageSpongeRammer.Affordance>
  > =
    prepare<AutoMovieArchetypeStageSpongeRammer.Affordance>(
      "spongeRammer",
      params,
      seed,
    );
  FIELD_IMPLEMENTS.build(
    builder,
    "spongeRammer",
    d.length!,
    d.shaftDiameter! / 2,
    d.mass!,
  );
  return builder.build(d.mass!);
}
