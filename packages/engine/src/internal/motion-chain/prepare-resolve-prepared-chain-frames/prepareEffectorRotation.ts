import type {
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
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
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        reading.lower.worldRotation,
        effectorBaseRotation,
      ),
      reading.endArticulation ?? AutoMovieEngineQuaternion.identity(),
    );
}
