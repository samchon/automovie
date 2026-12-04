import type { IAutoMovieTransform } from "@automovie/interface";

import type { ITilt } from "./ITilt";
import { preparePlace } from "./preparePlace";
import { about } from "./about";

/**
 * A placement pitched by a lean about its own root on the floor.
 * Returns: The reader of the placement and the lean, degrees, positive
 * nose-down: the placement unchanged without a lean, else a new one.
 */
export function prepareLean(): (
  placement: IAutoMovieTransform,
  degrees: number,
) => IAutoMovieTransform {
  const place: (
    placement: IAutoMovieTransform,
    yaw: number,
    tilt: ITilt | undefined,
  ) => IAutoMovieTransform = preparePlace();
  return (placement: IAutoMovieTransform, degrees: number): IAutoMovieTransform =>
    degrees === 0
      ? placement
      : place(placement, 0, about({ y: 0, z: 0 }, (-degrees * Math.PI) / 180));
}
