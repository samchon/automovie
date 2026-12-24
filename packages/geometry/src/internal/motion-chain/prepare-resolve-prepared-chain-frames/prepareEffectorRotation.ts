import type {
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import type { IReading } from "./IReading";

/**
 * Compose the actual end articulation through the same captured fixed frame for
 * every rotation reader.
 */
export function prepareEffectorRotation({
  effectorBaseRotation,
}: Pick<
  IAutoMoviePreparedChainPlant,
  "effectorBaseRotation"
>): (reading: IReading) => IAutoMovieQuaternion {
  return (reading: IReading): IAutoMovieQuaternion =>
    AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(
        reading.lower.worldRotation,
        effectorBaseRotation,
      ),
      reading.endArticulation ?? AutoMovieGeometryQuaternion.identity(),
    );
}
