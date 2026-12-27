import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStageBayonet } from "../../models/weapons/AutoMovieArchetypeStageBayonet";
import { carvedForm } from "../detail-forms/carvedForm";
import { dressModel } from "../detail-forms/dressModel";
import { LONG_GUN_BUILD } from "../firearm-geometry/LONG_GUN_BUILD";
import { declareSocketBayonet } from "../firearm-geometry/declareSocketBayonet";
import { drawSocketBayonet } from "../firearm-geometry/drawSocketBayonet";
import { STAGE_BAYONET_COLORS } from "./STAGE_BAYONET_COLORS";
import { STAGE_BAYONET_SIZES } from "./STAGE_BAYONET_SIZES";

/** Declare an inert socket bayonet bored for the musket's barrel. */
export function createStageBayonetArchetype(
  params: AutoMovieArchetypeStageBayonet.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageBayonet.Affordance,
  AutoMovieArchetypeStageBayonet.Dimension
> {
  const barrel: number = params.barrelRadius ?? LONG_GUN_BUILD.barrelRadius;
  const build = { ...STAGE_BAYONET_SIZES, ...params.build };
  const model = declareSocketBayonet(
    params.location,
    params.id,
    barrel,
    build,
    { ...STAGE_BAYONET_COLORS, ...params.colors },
  );
  return dressModel(model, params.detail, [[/^crank$/, NECK]], () =>
    drawSocketBayonet(barrel, build),
  );
}

/** A forged neck, slimmer between the socket and the shoulder. */
const NECK = carvedForm("z", [
  [0, 1, 1, 4],
  [0.5, 0.78, 0.82, 3],
  [1, 1, 1, 4],
]);
