import type {
  IAutoMoviePruningEnvelope,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare the test of a recipe-local point against the authored none, closed
 * box or closed sphere pruning envelope.
 */
export function preparePlantingContainsPoint(
  envelope: IAutoMoviePruningEnvelope,
): (point: IAutoMovieVector3) => boolean {
  if (envelope.kind === "none") return () => true;
  if (envelope.kind === "box") return (point) =>
      point.x >= envelope.min.x &&
      point.x <= envelope.max.x &&
      point.y >= envelope.min.y &&
      point.y <= envelope.max.y &&
      point.z >= envelope.min.z &&
      point.z <= envelope.max.z;
  const { center, radius } = envelope;
  const squared = radius * radius;
  return (point) => {
    const dx = point.x - center.x;
    const dy = point.y - center.y;
    const dz = point.z - center.z;
    return dx * dx + dy * dy + dz * dz <= squared;
  };
}
