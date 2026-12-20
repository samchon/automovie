import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryJointRomOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import { CONE_HALVINGS } from "./CONE_HALVINGS";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const bracketedCrossing = AutoMovieGeometryMath.bracketedCrossing;
const ROM_TOLERANCE = AutoMovieGeometryJointRomOperations.ROM_TOLERANCE;
const swingConeAngle = AutoMovieGeometryJointRomOperations.swingConeAngle;

export function prepareSwingConeBlend(
  anchorFlexion: number,
  anchorAbduction: number,
  swingDeg: number,
): (flexion: number, abduction: number) => number {
  const anchored: number =
    swingConeAngle(anchorFlexion, anchorAbduction) -
    swingDeg;
  return (flexion: number, abduction: number): number => {
    const end: number = swingConeAngle(flexion, abduction);
    if (end <= swingDeg) return 1;
    function at(t: number): number {
      return swingConeAngle(
        anchorFlexion + (flexion - anchorFlexion) * t,
        anchorAbduction + (abduction - anchorAbduction) * t,
      );
    }
    const travel: number = Math.hypot(
      flexion - anchorFlexion,
      abduction - anchorAbduction,
    );

  // Under a feasible anchor and monotonic segment, the retained lower end is
  // an admitted cone value.
    return bracketedCrossing({
      f: (t: number): number => at(t) - swingDeg,
      past: (excess: number): boolean => excess > 0,
      low: 0,
      high: 1,
      known: { low: anchored, high: end - swingDeg },
      tolerance: Math.max(
        powBinary64(2, -CONE_HALVINGS),
        travel > 0 ? ROM_TOLERANCE / travel : 1,
      ),
    }).low;
  };
}
