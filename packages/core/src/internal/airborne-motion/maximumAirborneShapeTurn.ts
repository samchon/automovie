import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { IPosedBody } from "../body-momentum/IPosedBody";

/**
 * Greatest shortest-arc angle in radians among matching principal frames.
 */
export function maximumAirborneShapeTurn(
  a: IPosedBody,
  b: IPosedBody,
): number {
  let largest: number = 0;
  for (let i: number = 0; i < a.parts.length; ++i) {
    const angle: number = AutoMovieCoreQuaternion.angle(
      a.parts[i]!.inertiaRotation,
      b.parts[i]!.inertiaRotation,
    );
    largest = Math.max(largest, angle);
  }
  return largest;
}
