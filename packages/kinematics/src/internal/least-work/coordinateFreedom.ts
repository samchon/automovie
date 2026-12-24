import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

/** What the rig states about one coordinate of a joint, or `null` for a channel. */
export function coordinateFreedom(
  { rig, links, coordinates }: IAutoMovieResolvedRig,
  number: number,
): IAutoMovieRigFreedom | null {
  const { link, motion } = coordinates[number]!;
  if (link < 0) return null;
  const { joint, first } = links[link]!;
  const { motion: joined } = rig.joints![joint]!;
  if (joined.type === "axes") return joined.axes[number - first]!;
  return motion === "swing-x"
    ? joined.x
    : motion === "swing-y"
      ? joined.y
      : joined.twist;
}
