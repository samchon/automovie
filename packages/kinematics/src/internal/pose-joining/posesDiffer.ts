import type { IAutoMovieResolvedPart, IAutoMovieResolvedPose } from "@automovie/interface";

/**
 * Whether the unknown values of a body differ between the two sides of a second.
 *
 * Both sides are one solved pose with two sets of rates, so they are compared bit by
 * bit and no tolerance is needed.
 */
export function posesDiffer(
  before: IAutoMovieResolvedPose,
  after: IAutoMovieResolvedPose,
  unknown: IAutoMovieResolvedPart.IUnknown,
): boolean {
  const [one, other] = [before, after].map((pose) => pose.bodies.find((body) => body.body === unknown.body));
  if (!one || !other) return false;
  const { position: p, rotation: r } = one.root;
  const { position: q, rotation: s } = other.root;
  return unknown.coordinates.some((coordinate) => one.values[coordinate] !== other.values[coordinate]) ||
    (unknown.root && (p.x !== q.x || p.y !== q.y || p.z !== q.z || r.x !== s.x || r.y !== s.y || r.z !== s.z || r.w !== s.w));
}
