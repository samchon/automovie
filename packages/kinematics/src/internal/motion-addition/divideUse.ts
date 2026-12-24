import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

/**
 * The part of each coordinate in what several share.
 *
 * Without stated parts they are equal, unless a joint states its comfort. Then the pose decides
 * them, and the answer is `null`.
 */
export function divideUse(
  { rig, coordinates: all }: IAutoMovieResolvedRig,
  { coordinates, shares }: IAutoMovieResolvedCoordinateUse,
): readonly number[] | null {
  if (shares !== null) return Array.from(shares);
  const eased: boolean = coordinates.some((one) => {
    const { of, axis } = all[one]!;
    const motion = rig.joints?.find(({ id }) => id === of)?.motion;
    const freedom = motion?.type === "axes"
      ? motion.axes.find(({ id }) => id === axis)
      : motion?.[axis as "x" | "y" | "twist"];
    return freedom?.comfort !== undefined;
  });
  return eased
    ? null
    : Array.from(coordinates, (): number => 1 / coordinates.length);
}
