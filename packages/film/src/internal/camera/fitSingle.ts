import { AutoMovieGeometryBinary64Operations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedCamera, IAutoMovieVector3 } from "@automovie/interface";

import type { ISingleGate } from "./ISingleGate";
import type { ISinglePlacement } from "./ISinglePlacement";

export function fitSingle(
  input: Pick<ISinglePlacement, "points" | "projection">,
  gate: ISingleGate,
): IAutoMovieResolvedCamera | null {
  const { points, projection: p } = input;
  const { rotation, inverse, axis, upper, lower, centre } = gate;
  if (points.length < 2) return null;
  const base: IAutoMovieVector3 = points[0]!;
  // Compare world dot products before rounding the difference or rotation.
  function sameDepth(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return a === b || AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [axis.x, a.x], [axis.y, a.y], [axis.z, a.z],
      [-axis.x, b.x], [-axis.y, b.y], [-axis.z, b.z],
    ]) === 0;
  }

  // Gaffer 1ed7cca1bb0f src/GafferScene/FramingConstraint.cpp:265–332,503–562.
  // The authored edges define two planes. Translate each to its limiting
  // joint, then intersect them without changing the lens or clip distances.
  const count: number = points.length;
  const offsets: Float64Array = new Float64Array(count);
  const depths: Float64Array = new Float64Array(count);
  let left: number = 0;
  let right: number = 0;
  let high: number = 0;
  let low: number = 0;
  for (let i: number = 0; i < count; ++i) {
    const site: IAutoMovieVector3 = points[i]!;
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(inverse,
      AutoMovieGeometryVector3.subtract(site, base));
    const z: number = sameDepth(site, base) ? 0 : local.z;
    const offset: number = local.x + centre * z;
    // Own-arithmetic overflow check on oblique ray projection.
    if (Math.abs(offset) === Infinity) return null;
    offsets[i] = offset;
    depths[i] = z;
    if (offset < offsets[left]! || (offset === offsets[left] && z > depths[left]!)) left = i;
    if (offset > offsets[right]! || (offset === offsets[right] && z > depths[right]!)) right = i;
    const lowCandidate: number = local.y + lower * z;
    const highCandidate: number = local.y + upper * z;
    if (lowCandidate < low) low = lowCandidate;
    if (highCandidate > high) high = highCandidate;
  }
  const depth: number = (high - low) / (upper - lower);
  // Gaffer python/GafferSceneTest/FramingConstraintTest.py:250–352.
  // Equal lateral margins in metres need not center the picture. Require
  // co-depth horizontal supports and check closer sites against their rays.
  if (!sameDepth(points[left]!, points[right]!)) return null;
  const mid: number = offsets[left]! / 2 + offsets[right]! / 2;
  const half: number = offsets[right]! / 2 - offsets[left]! / 2;
  const support: number = depth - depths[left]!;
  if (support < p.near || support > p.far) return null;
  for (let i: number = 0; i < count; ++i) {
    const distance: number = depth - depths[i]!;
    if (distance < p.near || distance > p.far) return null;
    if (distance < support && AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
      [Math.abs(offsets[i]! - mid), support], [-half, distance],
    ]) === 1) return null;
  }
  const local: IAutoMovieVector3 = {
    x: mid - centre * depth,
    y: high - upper * depth,
    z: depth,
  };
  const position: IAutoMovieVector3 = AutoMovieGeometryVector3.add(base,
    AutoMovieGeometryQuaternion.rotateVector(rotation, local));
  // Own-arithmetic overflow check on camera position reconstruction.
  return Math.abs(position.x) === Infinity || Math.abs(position.y) === Infinity || Math.abs(position.z) === Infinity
    ? null : { position, rotation };
}
