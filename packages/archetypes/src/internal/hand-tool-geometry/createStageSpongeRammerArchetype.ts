import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";


import type { ILongImplementDrawParams } from "./ILongImplementDrawParams";
import type { ILongImplementDrawPrepareResult } from "./ILongImplementDrawPrepareResult";
import { buildSpongeRammerFieldImplement } from "./buildSpongeRammerFieldImplement";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

import { AutoMovieArchetypeStageSpongeRammer } from "../../props/AutoMovieArchetypeStageSpongeRammer";

/** Inert sponge-and-rammer prop with visible end markers and a shaft hold. */
export function createStageSpongeRammerArchetype(
  params: Pick<
    ILongImplementDrawParams,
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
  }: ILongImplementDrawPrepareResult<"spongeRammer", AutoMovieArchetypeStageSpongeRammer.Affordance> =
    prepareLongImplementDraw<"spongeRammer", AutoMovieArchetypeStageSpongeRammer.Affordance>(
      "spongeRammer",
      params,
      seed,
    );
  buildSpongeRammerFieldImplement(
    builder,
    d.length,
    d.shaftDiameter / 2,
    d.mass,
  );
  return builder.build(d.mass);
}
