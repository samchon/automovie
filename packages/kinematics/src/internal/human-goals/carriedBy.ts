import type { IAutoMovieMotionFrameTarget as Target } from "@automovie/interface";

/**
 * Whose body or prop a declared place moves with, null for one that is fixed in the world.
 *
 * @param performer Who declares the place.
 */
export function carriedBy(target: Target, performer: string): string | null {
  if (target.type === "world") return null;
  if (
    target.type === "offset" ||
    target.type === "proportional" ||
    target.type === "extended"
  )
    return carriedBy(target.of, performer);
  return "entity" in target && typeof target.entity === "string"
    ? target.entity
    : performer;
}
