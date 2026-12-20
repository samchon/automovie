import type { AutoMovieVector3Tuple, IAutoMovieHumanEyelid } from "@automovie/interface";

import { humanEyeGlobeDerive } from "../head/eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../head/eye-globe/humanEyeGlobeDimensions";
import { humanEyelidRule } from "../head/eyelid/humanEyelidRule";
import { humanOrbitalTriangleDeficit } from "../head/eyelid/humanOrbitalTriangleDeficit";

/**
 * Restore the tear gap after subdivision rounds the pinned contact line.
 *
 * The registered gaze is +X. In millimetres, scale X to turn the sclera
 * into a sphere. A degenerate triangle measures the whole refined chord.
 * The larger incident lift preserves both supports and the frontal opening.
 */
export function supportHumanCageMargin(
  positions: Float64Array,
  loop: Int32Array,
  globe: IAutoMovieHumanEyelid.IGlobe,
): void {
  const { axial, cornealCentre } = humanEyeGlobeDerive();
  const { radial, cornealRadius } = humanEyeGlobeDimensions;
  const scale: number = radial / axial;
  const lifts: Float64Array = new Float64Array(loop.length);
  function point(i: number): AutoMovieVector3Tuple {
    const k: number = 3 * loop[i]!;
    return [
      positions[k]! - globe.centre[0],
      positions[k + 1]! - globe.centre[1],
      positions[k + 2]! - globe.centre[2],
    ];
  }
  for (let i: number = 0; i < loop.length; i++) {
    const j: number = (i + 1) % loop.length;
    const a: AutoMovieVector3Tuple = point(i);
    const b: AutoMovieVector3Tuple = point(j);
    const x: number = a[0];
    const y: number = b[0];
    a[0] *= scale;
    b[0] *= scale;
    const white: number = humanOrbitalTriangleDeficit(a, b, b, radial) / scale;
    a[0] = x - cornealCentre;
    b[0] = y - cornealCentre;
    const lift: number = humanEyelidRule.gap + Math.max(
      white, humanOrbitalTriangleDeficit(a, b, b, cornealRadius),
    );
    lifts[i] = Math.max(lifts[i]!, lift);
    lifts[j] = Math.max(lifts[j]!, lift);
  }
  for (let i: number = 0; i < loop.length; i++)
    positions[3 * loop[i]!]! += lifts[i]!;
}
