import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_LOCK } from "./BOAT_RECIPE_LOCK";

import type { IBoatOarsGeometry } from "./IBoatOarsGeometry";
import { BOAT_OARS_INBOARD } from "./BOAT_OARS_INBOARD";
import { BOAT_OARS_RATIO } from "./BOAT_OARS_RATIO";
import { BOAT_OARS_CLEAR } from "./BOAT_OARS_CLEAR";

/**
 * An oar's measures and its lift's angles for a rowboat's dimensions.
 * Parameter d: The rowboat's drawn dimensions.
 * Returns: The geometry.
 */
export function geometryBoatOars(
  d: Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>,
): IBoatOarsGeometry {
  const span: number = d.beam!;
  const pivot: number = d.depth! - d.draft! + BOAT_RECIPE_LOCK;
  const inboard: number = span / 2 + BOAT_OARS_INBOARD;
  const outboard: number = inboard * BOAT_OARS_RATIO - inboard;
  const half: number = d.bladeWidth! / 2;
  const root: number = outboard - d.bladeLength!;
  function degrees(radians: number): number {
    return radians / AutoMovieArchetypeUnits.DEGREE;
  }

  // At rest the blade's upper root corner meets the water; lifted, its lower tip corner stands at a height above it.
  const rest: number = degrees(
    Math.asin(pivot / Math.hypot(root, half)) + Math.atan2(half, root),
  );
  function lifted(height: number): number {
    return (
      rest -
      degrees(
        Math.asin((pivot - height) / Math.hypot(outboard, half)) -
          Math.atan2(half, outboard),
      )
    );
  }
  return {
    span,
    pivot,
    inboard,
    outboard,
    rest,
    touch: lifted(0),
    clear: lifted(BOAT_OARS_CLEAR),
  };
}
