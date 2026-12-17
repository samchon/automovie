import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IBoatBladeAngles } from "./IBoatBladeAngles";

/** Absolute dip angles of the blade's corners about a horizontal oarlock. */
export function anglesBoatBlade(
  pivot: number,
  outboard: number,
  root: number,
  half: number,
  clearance: number,
  recoveredHalf: number = half,
): IBoatBladeAngles {
  // At working depth the upper root corner is the highest submerged corner.
  const working: number = -Math.asin(pivot / Math.hypot(root, half)) -
    Math.atan2(half, root);
  function angle(height: number, edge: number): number {
    const tipRadius: number = Math.hypot(outboard, edge);
    const crest: number = Math.atan2(edge, outboard);
    return (Math.asin((height - pivot) / tipRadius) +
      crest) /
      AutoMovieArchetypeUnits.DEGREE;
  }
  return {
    working: working / AutoMovieArchetypeUnits.DEGREE,
    touch: angle(0, half),
    clear: angle(clearance, recoveredHalf),
  };
}
