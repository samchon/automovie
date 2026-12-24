import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingValue,
} from "@automovie/interface";

/**
 * Tell whether the author stated the value and the rate with which a coordinate begins.
 *
 * The numbers of a start are filled with rest values, and only a stated one stands against
 * the first value of a base. A body that begins without an own start goes on from an
 * earlier motion, whose whole state is stated.
 */
export function statedStart(
  { staging, bodies }: IAutoMovieResolvedStaging,
  body: number,
  coordinate: number,
): { readonly value: boolean; readonly rate: boolean } {
  const { rig, start } = bodies[body]!;
  if (start === null) return { value: false, rate: false };
  const declared = staging.bodies[body]!.start;
  if (declared === undefined) return { value: true, rate: true };
  const { of, axis } = rig.coordinates[coordinate]!;
  const named: IAutoMovieStagingValue | undefined = declared.values?.find(
    (one: IAutoMovieStagingValue): boolean => {
      const share: number = rig.rig.shares?.findIndex(({ id }): boolean => id === one.of) ?? -1;
      return share >= 0
        ? rig.shares[share]!.coordinates.includes(coordinate)
        : one.of === of && (one.axis === undefined || one.axis === axis);
    },
  );
  return { value: named !== undefined, rate: named?.rate !== undefined };
}
