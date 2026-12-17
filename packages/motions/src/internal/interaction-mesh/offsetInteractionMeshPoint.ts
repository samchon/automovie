import type { IAutoMovieMotionHumanInteractionMesh } from "@automovie/interface";

/**
 * A contact's world-metre relative offset.
 */
export function offsetInteractionMeshPoint(
  c: IAutoMovieMotionHumanInteractionMesh.IContact,
): number[] {
  return [c.offset?.x ?? 0, c.offset?.y ?? 0, c.offset?.z ?? 0];
}
