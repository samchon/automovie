import type {
  IAutoMoviePruningEnvelope,
  IAutoMovieVector3,
} from "@automovie/interface";

import * as AutoMovieGeometryPolynomialRootsOperations from "../../operations/AutoMovieGeometryPolynomialRootsOperations";

const quadraticRoots = AutoMovieGeometryPolynomialRootsOperations.quadraticRoots;

/**
 * Prepare the forward distance where an inside-base unit-axis segment leaves
 * an authored box or sphere, or null when the exit is not before its end.
 */
export function preparePlantingPruningDistance(
  envelope: IAutoMoviePruningEnvelope,
): (
  base: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  length: number,
) => number | null {
  if (envelope.kind === "none") return () => null;
  if (envelope.kind === "box") {
    const low: number[] = [envelope.min.x, envelope.min.y, envelope.min.z];
    const high: number[] = [envelope.max.x, envelope.max.y, envelope.max.z];
    return (base, axis, length) => {
      let exit: number = Infinity;
      const from: number[] = [base.x, base.y, base.z];
      const direction: number[] = [axis.x, axis.y, axis.z];
      for (let at: number = 0; at < 3; ++at) {
        if (direction[at] === 0) continue;
        const bound: number = direction[at] > 0 ? high[at] : low[at];
        const distance: number = (bound - from[at]) / direction[at];
        if (distance < exit) exit = distance;
      }
      return exit < length ? exit : null;
    };
  }
  const { center, radius } = envelope;
  const squared = radius * radius;
  return (base, axis, length) => {
    const ox = base.x - center.x;
    const oy = base.y - center.y;
    const oz = base.z - center.z;
    const b = ox * axis.x + oy * axis.y + oz * axis.z;
    const c = ox * ox + oy * oy + oz * oz - squared;
    const roots: readonly number[] = quadraticRoots(1, 2 * b, c);
    if (roots.length === 0) return null;
    const exit: number = Math.max(...roots);
    return exit < length ? exit : null;
  };
}
