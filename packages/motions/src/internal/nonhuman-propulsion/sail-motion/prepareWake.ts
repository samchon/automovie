import { AutoMovieEngineMotionSail } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare a hull-relative wake elevation at one constant speed.
 *
 * Read points in metres from midships with +Z ahead. The reader gives metres
 * of elevation relative to still water. At or below 0.4 m/s, or with
 * nonpositive length or crest height, it returns zero.
 *
 * @see {@link https://github.com/2600th/web-ocean-3d/blob/9a165f2f980700b00ad2863accb033c28c398ed4/src/physics/Wake.ts | Web Ocean 3D, Wake.createAccumulateMaterial}
 */
export function prepareWake(
  props: AutoMovieEngineMotionSail.IWake,
): (point: IAutoMovieVector3) => number {
  return AutoMovieEngineMotionSail.prepareWake(props);
}
