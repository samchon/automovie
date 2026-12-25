import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import type { ITouchPair } from "../surface-touch/ITouchPair";
import { meetRound } from "../surface-touch/meetRound";
import { slipAlong } from "../surface-touch/slipAlong";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrackEnd } from "./ITrackEnd";
import { placeOfEnd } from "./placeOfEnd";

/**
 * Tell how fast the second surface of a relation passes the first one where both touch.
 *
 * It is the speed of the bodies' own points there and not that of the point of touch, which
 * wanders over both. So a surface that rolls has none, and one that turns on the spot has
 * its radius times the turn.
 *
 * @param end The upper side as the lower one sees it.
 * @param pair.first Whether the upper side is the first one.
 * @param pair.touch Both surfaces, or `null` over a plane.
 * @returns Metres per second along `x` and `z` of the relation.
 */
export function passSurface(
  end: ITrackEnd,
  { surface, first, touch }: { readonly surface: ISurfacePoints; readonly first: boolean; readonly touch: ITouchPair | null },
): readonly [x: number, z: number] {
  const { inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const { placeRate, axesRate }: ITrackEnd = end;
  const at: IAutoMovieRigidTransform = placeOfEnd(end);
  const met: IRoundTouch = meetRound(touch, surface, at);
  const point: IAutoMovieVector3 = rotateVector(inverse(at.rotation), met.arm);
  const speed = (row: 0 | 1 | 2): number => placeRate[row]! +
    point.x * axesRate[row]! +
    point.y * axesRate[3 +
    row]! +
    point.z * axesRate[6 +
    row]!;
  return slipAlong(met, surface.rolls && rotateVector(at.rotation, surface.rolls), first)(
    { x: speed(0), y: speed(1), z: speed(2) },
  );
}
