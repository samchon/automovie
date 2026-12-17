import type { IAutoMovieTransform } from "@automovie/interface";

import type { IEquinePitchTilt } from "./IEquinePitchTilt";
import { aboutEquinePitch } from "./aboutEquinePitch";
import { preparePlaceEquinePitch } from "./preparePlaceEquinePitch";

/**
 * A placement pitched by a lean about its own root on the floor.
 * @returns The reader of the placement and the lean, degrees, positive
 * nose-down: the placement unchanged without a lean, else a new one.
 */
export function prepareLeanEquinePitch(): (
  placement: IAutoMovieTransform,
  degrees: number,
) => IAutoMovieTransform {
  const place: (
    placement: IAutoMovieTransform,
    yaw: number,
    tilt: IEquinePitchTilt | undefined,
  ) => IAutoMovieTransform = preparePlaceEquinePitch();
  return (
    placement: IAutoMovieTransform,
    degrees: number,
  ): IAutoMovieTransform =>
    degrees === 0
      ? placement
      : place(
          placement,
          0,
          aboutEquinePitch({ y: 0, z: 0 }, (-degrees * Math.PI) / 180),
        );
}
