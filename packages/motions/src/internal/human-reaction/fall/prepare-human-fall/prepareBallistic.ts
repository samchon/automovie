import { AutoMovieCoreGravity } from "@automovie/core";

import type { IDescent } from "./IDescent";
import type { IState } from "./IState";

/**
 * A fall without drag to a plane the given drop below its origin.
 *
 * NASA Glenn, Flight Equations with Drag, with the drag term removed: the
 * velocity keeps its level part and loses `g` each second downward, so the
 * height is `y0 + w0 t - g t² / 2` and the plane is met at the later root of
 * that quadratic.
 * https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/flight-equations-with-drag/
 */
export function prepareBallistic(
  launch: IState,
  drop: number,
  g: number = AutoMovieCoreGravity.STANDARD,
): IDescent {
  const w: number = launch.velocity.y;
  // The later root of g t² / 2 - w t - drop = 0, in the form that adds
  // terms of one sign for either direction of the launch. Without gravity the
  // body meets the plane only while it moves toward it.
  const root: number = Math.sqrt(w * w + 2 * g * drop);
  return {
    end: g === 0
      ? (w < 0 ? -drop / w : drop === 0 ? 0 : Infinity)
      : w > 0 ? (w + root) / g : drop === 0 ? 0 : (2 * drop) / (root - w),
    at: (t: number): IState => ({
      position: {
        x: launch.position.x + launch.velocity.x * t,
        y: launch.position.y + w * t - (g * t * t) / 2,
        z: launch.position.z + launch.velocity.z * t,
      },
      velocity: { x: launch.velocity.x, y: w - g * t, z: launch.velocity.z },
    }),
  };
}
