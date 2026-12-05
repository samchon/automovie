import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { downSiegeClearance } from "./downSiegeClearance";
import { minimumSiegeClearance } from "./minimumSiegeClearance";
import { criticalSiegeClearance } from "./criticalSiegeClearance";
import { neighboursSiegeClearance } from "./neighboursSiegeClearance";

/**
 * Lowest finite-cylinder surface for the X or sagittal source axis.
 */
export function cylinderSiegeClearance(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  radius: number,
  height: number,
  first: number,
  last: number,
): number {
  const length: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(to, from),
  );
  if (length <= 0 || radius < 0)
    throw new RangeError("Siege support needs an actual cylinder");
  const candidates: Set<number> = new Set([first, last]);
  let low: number = Infinity;
  if (from.y === to.y && from.z === to.z) {
    low = downSiegeClearance(
      minimumSiegeClearance(height, from.y - height, from.z, first, last) - radius,
    );
    criticalSiegeClearance(candidates, from.y - height, from.z, first, last);
  } else {
    if (from.x !== to.x)
      throw new RangeError("Siege cylinder axis must be X or sagittal");
    const y: number = (to.y - from.y) / length;
    const z: number = (to.z - from.z) / length;
    for (const point of [from, to])
      for (const sign of [-1, 1] as const) {
        const cosine: number = point.y - height + sign * radius * z;
        const sine: number = point.z - sign * radius * y;
        low = Math.min(low, minimumSiegeClearance(height, cosine, sine, first, last));
        criticalSiegeClearance(candidates, cosine, sine, first, last);
      }
  }
  const rest: ReturnType<typeof AutoMovieArchetypeFrame.upright> = {
    translation: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(from, to),
      0.5,
    ),
    rotation: AutoMovieEngineMath.rotationBetween(
      { x: 0, y: 1, z: 0 },
      AutoMovieEngineVector3.subtract(to, from),
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
  for (const angle of neighboursSiegeClearance(candidates, first, last)) {
    const current: typeof rest = AutoMovieArchetypeFrame.move(
      AutoMovieArchetypeFrame.turn(
        { x: 0, y: height, z: 0 },
        { x: -1, y: 0, z: 0 },
        angle,
      ),
      rest,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      current.rotation,
      { x: 0, y: 1, z: 0 },
    );
    low = Math.min(
      low,
      current.translation.y -
        (Math.abs(axis.y) * length) / 2 -
        radius * Math.hypot(axis.x, axis.z),
    );
  }
  return low;
}
