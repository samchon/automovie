import {
  bracketedCrossingMath,
} from "../../math/internal/bracketedCrossingMath";
import { AutoMovieEngineRomTolerance } from "../AutoMovieEngineRomTolerance";
import { swingConeAngleKinematics } from "./swingConeAngleKinematics";

/*
 * From a feasible anchor toward an outside endpoint, the greatest parameter
 * read whose swing stays inside the cone, to the joint resolution
 * (`AutoMovieEngineRomTolerance`, degrees of swing). The swing along the
 * segment is continuous, so the bracket is closed by false position and
 * whatever width that leaves by bisection (`bracketedCrossing`); the retained
 * lower end is a parameter actually read inside the cone. The swing moves at
 * most a degree per degree of flexion and abduction travelled, so a parameter
 * bracket of the tolerance over the segment's length in degrees leaves the
 * swing within the tolerance of the cone: no clamp needs finer, and a sample
 * no longer closes forty bisections per clamped joint. There is no closed
 * form: cos(f/2) cos(a/2) along the segment sums two sinusoids of different
 * frequencies. The largest-boundary interpretation requires monotonic swing
 * on that segment, a premise current admission does not prove for unrestricted
 * multi-turn overrides. An already admitted endpoint returns one.
 */
export function swingConeBlendKinematics(
  flexion: number,
  abduction: number,
  anchorFlexion: number,
  anchorAbduction: number,
  swingDeg: number,
): number {
  const end: number = swingConeAngleKinematics(flexion, abduction);
  if (end <= swingDeg) return 1;
  function at(t: number): number {
    return swingConeAngleKinematics(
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
  return bracketedCrossingMath({
    f: (t: number): number => at(t) - swingDeg,
    past: (excess: number): boolean => excess > 0,
    low: 0,
    high: 1,
    known: { low: at(0) - swingDeg, high: end - swingDeg },
    tolerance: Math.max(
      2 ** -HALVINGS,
      travel > 0 ? AutoMovieEngineRomTolerance / travel : 1,
    ),
  }).low;
}

/*
 * The finest bracket the search closes to, about 1e-12 of the segment, for a
 * segment so long in degrees that the tolerance's share is finer still.
 */
const HALVINGS: number = 40;