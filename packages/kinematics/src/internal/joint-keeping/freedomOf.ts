import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
} from "@automovie/interface";

/** What the declared rig states of a coordinate, or `null` for a channel. */
export function freedomOf(
  rig: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigFreedom | null {
  const { of, axis, motion }: IAutoMovieResolvedCoordinate = rig.coordinates[coordinate]!;
  const joint: IAutoMovieRigJoint | undefined = rig.rig.joints?.find(
    (one) => one.id === of,
  );
  if (motion === "channel" || joint === undefined) return null;
  if (joint.motion.type === "axes")
    return joint.motion.axes.find((one) => one.id === axis) ??
    null;
  if (motion === "swing-x") return joint.motion.x;
  return motion === "swing-y" ? joint.motion.y : joint.motion.twist;
}
