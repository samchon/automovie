import type {
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

/**
 * List every collider the world binds for a segment.
 *
 * The drawn shapes come first, then the simulation-only contact shapes, such
 * as a foot's sole box, which are what meets the floor.
 */
export function collectPhysicalSupportColliders(
  segment: IAutoMoviePhysicalSegment,
): IAutoMoviePhysicalShape[] {
  return [...segment.shapes, ...(segment.contactShapes ?? [])];
}
