import type { IAutoMovieQuaternion } from "@automovie/interface";

/** Read the components in snapshot order. */
export function quaternionXpbdWorldSnapshotState(
  q: IAutoMovieQuaternion,
): [number, number, number, number] {
  return [q.x, q.y, q.z, q.w];
}
