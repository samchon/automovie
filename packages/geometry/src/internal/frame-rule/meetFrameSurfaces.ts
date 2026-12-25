import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import type { ISurfaceMeeting } from "../surface-line/ISurfaceMeeting";
import { meetSurfaceLine } from "../surface-line/meetSurfaceLine";
import type { IFrameMeeting } from "./IFrameMeeting";
import type { IFrameSurface } from "./IFrameSurface";

/**
 * Find the first of several surfaces that a line meets.
 *
 * @param along Unit direction in world axes.
 * @param sunk Metres by which a start may lie inside and still stand on a surface.
 * @returns `null` when the line meets none.
 */
export function meetFrameSurfaces(
  start: IAutoMovieVector3,
  along: IAutoMovieVector3,
  surfaces: readonly IFrameSurface[],
  sunk: number,
): IFrameMeeting | null {
  let first: IFrameMeeting | null = null;
  for (const [surface, { link, solid, inWorld }] of surfaces.entries()) {
    const back: IAutoMovieRigidTransform | null = inWorld
      ? null
      : inverse(link.at);
    const inward = (one: IAutoMovieVector3): IAutoMovieVector3 =>
      back ? rotateVector(back.rotation, one) : one;
    const outward = (one: IAutoMovieVector3): IAutoMovieVector3 =>
      back ? rotateVector(link.at.rotation, one) : one;
    const found: ISurfaceMeeting | null = meetSurfaceLine(
      solid,
      back ? preparePoint(back)(start) : start,
      inward(along),
      sunk,
    );
    if (found === null || (first !== null && first.distance <= found.distance))
      continue;
    const { bend, distance, normal }: ISurfaceMeeting = found;
    first = {
      surface,
      distance,
      normal: outward(normal),
      turn: (one: IAutoMovieVector3): IAutoMovieVector3 => {
        const { x, y, z }: IAutoMovieVector3 = inward(one);
        const row = (at: number): number =>
          bend[at]! * x + bend[at + 1]! * y + bend[at + 2]! * z;
        return outward({ x: row(0), y: row(3), z: row(6) });
      },
    };
  }
  return first;
}
