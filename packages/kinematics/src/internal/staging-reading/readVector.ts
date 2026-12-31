import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingVector3,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ReadOperand } from "./ReadOperand";

/** Read each component into a plain number. A vector that has only such numbers stays as it is. */
export function readVector(
  vector: IAutoMovieStagingVector3,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  read: (...asked: Parameters<ReadOperand>) => number,
): IAutoMovieVector3 {
  return isPlain(vector)
    ? vector
    : {
        x: read(vector.x, [...segments, "x"]),
        y: read(vector.y, [...segments, "y"]),
        z: read(vector.z, [...segments, "z"]),
      };
}

function isPlain(vector: IAutoMovieStagingVector3): vector is IAutoMovieVector3 {
  return (
    typeof vector.x === "number" &&
    typeof vector.y === "number" &&
    typeof vector.z === "number"
  );
}
