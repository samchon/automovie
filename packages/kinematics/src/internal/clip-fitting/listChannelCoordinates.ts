import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { findRigCoordinates } from "./findRigCoordinates";

/** The coordinate of the rig that each mapped channel drives. */
export function listChannelCoordinates(
  { rig, map }: AutoMovieKinematicsClipFitting.IProps,
): readonly number[] {
  if (map.channels.length === 0) return [];
  const resolve = findRigCoordinates(rig);
  return map.channels.map(({ to }) => resolve({ of: to })!.coordinates[0]!);
}
