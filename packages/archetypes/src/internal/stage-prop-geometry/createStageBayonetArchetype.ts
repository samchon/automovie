import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { LONG_GUN_BUILD } from "../firearm-geometry/LONG_GUN_BUILD";
import { declareSocketBayonet } from "../firearm-geometry/declareSocketBayonet";
import { STAGE_BAYONET_COLORS } from "./STAGE_BAYONET_COLORS";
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
    params.barrelRadius ?? LONG_GUN_BUILD.barrelRadius,
    { ...STAGE_BAYONET_SIZES, ...params.build },
    { ...STAGE_BAYONET_COLORS, ...params.colors },
  );
}
