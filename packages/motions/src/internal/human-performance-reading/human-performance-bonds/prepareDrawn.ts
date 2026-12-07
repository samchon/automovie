import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The bound ends in their frame, no further apart than the slack: two drawn
 * together about their middle, one drawn to its frame's origin.
 */
export function prepareDrawn(
  slack: number,
): (
  places: readonly IAutoMovieRigidTransform[],
) => readonly IAutoMovieRigidTransform[] {
  return (
    places: readonly IAutoMovieRigidTransform[],
  ): readonly IAutoMovieRigidTransform[] => {
    const middle: IAutoMovieVector3 =
      places.length === 1
        ? AutoMovieEngineVector3.create()
        : AutoMovieEngineVector3.prepareLerp(
            places[0]!.position,
            places[1]!.position,
          )(0.5);
    const apart: number =
      places.length === 1
        ? AutoMovieEngineVector3.length(places[0]!.position)
        : AutoMovieEngineVector3.distance(
            places[0]!.position,
            places[1]!.position,
          );
    return apart <= slack
      ? places
      : places.map(
          (place: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
            position: AutoMovieEngineVector3.prepareLerp(
              middle,
              place.position,
            )(slack / apart),
            rotation: place.rotation,
          }),
        );
  };
}
