import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSound,
} from "@automovie/interface";

/**
 * How far a body stands in one of its sounds, from 0 at rest to 1 in the whole sound: the
 * mean of the parts of the way that the coordinates of the sound have gone. It is null
 * where the body has no such sound, or the sound moves nothing.
 *
 * @param rig The admitted rig of the body.
 * @param values The values of all its coordinates.
 * @param sound Id of the sound.
 */
export function soundOpening(
  { rig, coordinates, shares }: Pick<IAutoMovieResolvedRig, "rig" | "coordinates" | "shares">,
  values: ArrayLike<number>,
  sound: string,
): number | null {
  const made: IAutoMovieRigSound | undefined = rig.sounds?.find(
    ({ id }): boolean => id === sound,
  );
  const parts: number[] = [];
  for (const { of, axis, value } of made?.values ?? []) {
    if (value === 0) continue;
    const at: number = coordinates.findIndex(
      (coordinate): boolean => coordinate.of === of && (axis === undefined || coordinate.axis === axis),
    );
    const share: number = rig.shares?.findIndex(({ id }): boolean => id === of) ??
      -1;
    const moved: readonly number[] = at < 0
      ? Array.from(shares[share]?.coordinates ?? [])
      : [at];
    parts.push(
      moved.reduce((sum, i): number => sum + values[i]! - coordinates[i]!.rest, 0) / value,
    );
  }
  return parts.length === 0
    ? null
    : Math.min(
        1,
        Math.max(
          0,
          parts.reduce((sum, part): number => sum + part, 0) / parts.length,
        ),
      );
}
