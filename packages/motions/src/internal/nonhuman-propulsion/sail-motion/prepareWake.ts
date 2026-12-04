import { AutoMovieEngineMotionSail } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare a hull-relative wake elevation at one constant speed.
 *
 * @see {@link https://github.com/2600th/web-ocean-3d/blob/9a165f2f980700b00ad2863accb033c28c398ed4/src/physics/Wake.ts | Web Ocean 3D, Wake.createAccumulateMaterial}
 */
export function prepareWake(
  props: AutoMovieEngineMotionSail.IWake,
): (point: IAutoMovieVector3) => number {
  return AutoMovieEngineMotionSail.prepareWake(props);
}
