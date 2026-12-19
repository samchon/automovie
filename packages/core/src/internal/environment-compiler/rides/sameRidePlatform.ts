import type { IAutoMovieVector3 } from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IRidePlatform } from "./IRidePlatform";

/**
 * Whether two stations state one platform: corner on corner, as thick and with
 * the same finish.
 *
 * `createTrackedRide` of automovie `aae68a6b2c`
 * (`track-construction/createTrackedRide.ts`) built one platform for the stops at
 * one distance, as at the start and the finish of a loop.
 */
export function sameRidePlatform(a: IRidePlatform, b: IRidePlatform): boolean {
  const { finish: one, thickness } = a.station;
  const { finish: other } = b.station;
  if (
    thickness !== b.station.thickness ||
    one.color !== other.color ||
    one.metallic !== other.metallic ||
    one.roughness !== other.roughness ||
    one.material !== other.material
  )
    return false;
  const ring: IAutoMovieVector3[] = placeCorners(b);
  return placeCorners(a).every(({ x, y, z }, i): boolean => {
    const corner: IAutoMovieVector3 = ring[i]!;
    return (
      Math.hypot(x - corner.x, y - corner.y, z - corner.z) <= ENVIRONMENT_TOUCH
    );
  });
}

function placeCorners({
  station: { width, length },
  frame: { translation, rotation },
}: IRidePlatform): IAutoMovieVector3[] {
  return [
    { x: -width / 2, y: 0, z: -length / 2 },
    { x: width / 2, y: 0, z: -length / 2 },
    { x: width / 2, y: 0, z: length / 2 },
    { x: -width / 2, y: 0, z: length / 2 },
  ].map(preparePoint({ position: translation, rotation }));
}
