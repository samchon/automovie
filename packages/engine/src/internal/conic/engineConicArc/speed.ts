import { AutoMovieEngineConicArcField } from "../../../geometry/AutoMovieEngineConicArcField";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";

/** Native speed, in source length per unit parameter. */
export function speed(a: number, b: number, r: number, t: number): number {
  const velocity: readonly [number, number] =
    AutoMovieEngineConicArcField.velocity(
      AutoMovieEngineConicFieldJet.NUMBER,
      a,
      b,
      AutoMovieEngineConicArcField.weight(
        AutoMovieEngineConicFieldJet.NUMBER,
        r,
      ),
      t,
    );
  return Math.hypot(...velocity);
}
