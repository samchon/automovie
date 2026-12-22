import type {
  IAutoMovieModelProducts,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import type { humanFinding } from "./humanFinding";
import { humanSurfaceFinding } from "./humanSurfaceFinding";

/** Build the neutral body surface that one skin preparation binds and draws. */
export function prepareHumanSkinSurface(
  _input: IAutoMovieModelProducts.ISkinPreparation,
): IAutoMovieResult<IRegisteredHumanConstruction.IPacked, ReturnType<typeof humanFinding>, null> {
  return { success: false, value: null, errors: [humanSurfaceFinding("human.skin")] };
}
