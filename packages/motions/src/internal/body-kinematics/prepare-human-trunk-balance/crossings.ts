import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IArc } from "./IArc";

/**
 * Angles in radians where the moving mass centre meets a hull edge's supporting
 * line.
 */
export function* crossings(
  arc: IArc,
  hull: readonly IAutoMovieVector3[],
): Iterable<number> {
  for (const [index, point] of hull.entries()) {
    const edge: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hull[(index + 1) % hull.length]!,
      point,
    );
    const inward: IAutoMovieVector3 = { x: -edge.z, y: 0, z: edge.x };
    const a: number = AutoMovieEngineVector3.dot(arc.radial, inward);
    const b: number = AutoMovieEngineVector3.dot(arc.tangent, inward);
    const c: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, arc.fixed),
      inward,
    );
    const radius: number = Math.hypot(a, b);
    if (radius === 0 || Math.abs(c) > radius) continue;
    const phase: number = Math.atan2(b, a);
    const angle: number = Math.acos(c / radius);
    for (const solution of [phase - angle, phase + angle])
      yield (AutoMovieEngineMath.wrapDegrees((solution * 180) / Math.PI) *
        Math.PI) /
        180;
  }
}
