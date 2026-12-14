import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Direct geometric observations of actual rendered cylinder data.
 */
export namespace archetypeSpanObservation {
  /**
   * Measure the two actual cylinder axis endpoints.
   */
  export function ends(
    part: IAutoMovieModelPart,
  ): readonly [IAutoMovieVector3, IAutoMovieVector3] {
    if (
      part.geometry.type !== "primitive" ||
      part.geometry.shape.type !== "cylinder" ||
      part.transform === null ||
      part.transform === undefined
    )
      throw new Error(
        "The observed line must be an actual transformed cylinder",
      );
    const half: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      part.transform.rotation,
      { x: 0, y: part.geometry.shape.height / 2, z: 0 },
    );
    return [
      AutoMovieCoreVector3.subtract(part.transform.translation, half),
      AutoMovieCoreVector3.add(part.transform.translation, half),
    ];
  }
}
