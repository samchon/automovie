import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingNumber } from "@automovie/interface";

import type { IReading } from "./IReading";
import { canonicalValue } from "./canonicalValue";

/**
 * An unkeyed draw in an exact bound uses its path in the lower bound.
 * Compare the two expressions only when evaluation meets such a draw.
 */
export function alignUnkeyedDraws(
  reading: IReading,
  least: unknown,
  most: IAutoMovieStagingNumber,
  depth: number,
  leastPrefix: AutoMovieGeometryRigReadingOperations.ReadingPath,
): (path: AutoMovieGeometryRigReadingOperations.ReadingPath) => string | undefined {
  let equal: boolean | undefined;
  return (path) => {
    equal ??= least === most || canonicalValue(reading, least) === canonicalValue(reading, most);
    return equal ? [...leastPrefix, ...path.slice(depth)].join(".") : undefined;
  };
}
