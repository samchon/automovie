import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { LONG_GUN_BARREL_RADIUS } from "../firearm-geometry/LONG_GUN_BARREL_RADIUS";
import { declareSocketBayonet } from "../firearm-geometry/declareSocketBayonet";
import { STAGE_BAYONET_SIZES } from "./STAGE_BAYONET_SIZES";

/** Declare an inert socket bayonet bored for the musket's barrel. */
export function createStageBayonetArchetype(
  params: AutoMovieArchetypeStageBayonet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBayonet.Affordance,
  AutoMovieArchetypeStageBayonet.Dimension
> {
  return declareSocketBayonet(
    params.location,
    params.id,
    params.barrelRadius ?? LONG_GUN_BARREL_RADIUS,
    { ...STAGE_BAYONET_SIZES, ...params.build },
  );
}
