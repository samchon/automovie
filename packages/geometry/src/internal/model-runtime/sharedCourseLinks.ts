import type { IAutoMovieTransform } from "@automovie/interface";

import { of } from "../rigid-transforms/transform";
import { prepareAxisAngle } from "../rotation/quaternion";
import { heading } from "../vectors/vector3/heading";
import type { ICoursePin } from "./ICoursePin";

/** Stand each link of a chain midway between its two pins, with `+Z` toward the front one. */
export function sharedCourseLinks(
  pins: readonly ICoursePin[],
): readonly IAutoMovieTransform[] {
  const turn: ReturnType<typeof prepareAxisAngle> = prepareAxisAngle({ x: 0, y: 1, z: 0 });
  return pins.slice(1).map((front, i): IAutoMovieTransform => {
    const back: ICoursePin = pins[i]!;
    const dx: number = front.x - back.x;
    const dz: number = front.z - back.z;
    return of(
      { x: back.x + dx / 2, y: 0, z: back.z + dz / 2 },
      turn(heading({ x: dx, z: dz })),
    );
  });
}
