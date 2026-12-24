import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { declareBladeCarrier } from "../costume-fittings/declareBladeCarrier";
import { declareCartridgeBox } from "../costume-fittings/declareCartridgeBox";
import { declareHolster } from "../costume-fittings/declareHolster";
import { declareQuiver } from "../costume-fittings/declareQuiver";
import { drawHolster } from "../costume-fittings/drawHolster";

/**
 * Declare a container worn on the body that a weapon or its ammunition is drawn
 * from and returned to: a belt holster for a handgun, a sword's scabbard, a
 * knife's or a dagger's sheath, an archer's quiver, or a soldier's cartridge
 * box.
 */
export function createHolsterArchetype(
  params: AutoMovieArchetypeHolster.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHolster.Affordance,
  AutoMovieArchetypeHolster.Dimension
> {
  if (params.kind === "pouch") return declareCartridgeBox(params, seed);
  const draw = drawHolster(params.kind, params, seed);
  if (params.kind === "scabbard" || params.kind === "sheath")
    return declareBladeCarrier(params.kind, draw, params);
  if (params.kind === "quiver") return declareQuiver(draw, params);
  return declareHolster(draw, params);
}
