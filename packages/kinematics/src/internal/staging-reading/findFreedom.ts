import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRig,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

/** What the rig declares of a coordinate, or `undefined` for a channel. */
export function findFreedom(
  rig: IAutoMovieRig,
  { of, axis }: Pick<IAutoMovieResolvedCoordinate, "of" | "axis">,
): IAutoMovieRigFreedom | undefined {
  const motion = rig.joints?.find(({ id }): boolean => id === of)?.motion;
  if (motion === undefined) return undefined;
  return motion.type === "axes"
    ? motion.axes.find(({ id }): boolean => id === axis)
    : motion[axis as "x" | "y" | "twist"];
}
