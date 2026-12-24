import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

/** What the rig states of a coordinate of a joint, or `null` for a channel. */
export function coordinateFreedomOf(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigFreedom | null {
  const { link } = rig.coordinates[coordinate]!;
  if (link < 0) return null;
  const { joint, first } = rig.links[link]!;
  const { motion } = rig.rig.joints![joint]!;
  if (motion.type === "axes") return motion.axes[coordinate - first]!;
  return [motion.x, motion.y, motion.twist][coordinate - first]!;
}
