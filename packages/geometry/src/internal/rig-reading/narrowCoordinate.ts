import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

/**
 * Write into a coordinate what narrows its range.
 *
 * @param freedom What the coordinate may do, `null` for a channel.
 * @param other Number of the coordinate that narrows it, -1 for none.
 */
export function narrowCoordinate(
  coordinate: IAutoMovieResolvedCoordinate,
  freedom: IAutoMovieRigFreedom | null | undefined,
  other: number,
): IAutoMovieResolvedCoordinate {
  const rows = freedom?.rangeBy?.rows;
  return other < 0 || rows === undefined
    ? coordinate
    : {
        ...coordinate,
        by: {
          coordinate: other,
          rows: Float64Array.from(
            rows.flatMap(({ at, least, most }): readonly number[] => [
              at,
              least,
              most,
            ]),
          ),
        },
      };
}
