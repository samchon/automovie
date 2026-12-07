import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { COSTUME_ARMOUR_FORWARD } from "./COSTUME_ARMOUR_FORWARD";

/**
 * A frame at a point with `+Y` along `up` and `+Z` as near the body's front as
 * `up` allows.
 */
export function frameAtCostumeArmour(
  at: IAutoMovieVector3,
  up: IAutoMovieVector3,
): IAutoMovieTransform {
  return AutoMovieArchetypeFrame.facing(
    at,
    up,
    AutoMovieEngineVector3.cross(up, COSTUME_ARMOUR_FORWARD),
  );
}
