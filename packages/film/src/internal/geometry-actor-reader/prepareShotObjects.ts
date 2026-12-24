import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { IAutoMovieCompiledShotSource } from "@automovie/interface";
import { AutoMovieKinematicsSequence } from "@automovie/kinematics";

import type { IShotObjects } from "./IShotObjects";
import { requireReader } from "./requireReader";

/**
 * Prepare a shot's object motions once, deferring a preparation error to the
 * first read so selectors that never read it still bind.
 */
export function prepareShotObjects(
  compiled: IAutoMovieCompiledShotSource,
): IShotObjects {
  try {
    const sequence: ReturnType<typeof AutoMovieGeometryKeyframesOperations.prepareClipSequence> =
      AutoMovieGeometryKeyframesOperations.prepareClipSequence(
        compiled.shot.objectMotions,
      );
    return {
      keys: sequence.keys,
      project: (places) =>
        requireReader(
          AutoMovieKinematicsSequence.prepareProjectClipSequence(
            sequence,
            places,
          ),
        ),
    };
  } catch (error) {
    return {
      keys: [],
      project: () => (): never => {
        throw error;
      },
    };
  }
}
