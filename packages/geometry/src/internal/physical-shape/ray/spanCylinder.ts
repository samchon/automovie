import type { IAutoMovieVector3 } from "@automovie/interface";

import { ZERO } from "../../vectors/vector3/ZERO";
import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { length } from "../../vectors/vector3/length";
import { scale } from "../../vectors/vector3/scale";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { spanSphere } from "./spanSphere";

/**
 * Intersect a line with a cylinder that ends in two flat disks.
 *
 * The cylinder is what an endless one and the slab between its ends have in common,
 * so the line is in it from the later entry to the earlier exit of the two.
 *
 * @param from The line's start from the cylinder's centre.
 * @param along The line's unit direction.
 * @param axis The cylinder's unit axis.
 */
export function spanCylinder(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  radius: number,
  halfLength: number,
): IPhysicalShapeRaySpan | undefined {
  const height: number = dot(from, axis);
  const climb: number = dot(along, axis);
  const beside: IAutoMovieVector3 = addScaled(from, axis, -height);
  const across: IAutoMovieVector3 = addScaled(along, axis, -climb);
  const share: number = length(across);

  let enter: number = -Infinity;
  let leave: number = Infinity;
  let normal: IAutoMovieVector3 = scale(axis, climb > 0 ? -1 : 1);
  if (climb !== 0) {
    enter = (-halfLength * Math.sign(climb) - height) / climb;
    leave = (halfLength * Math.sign(climb) - height) / climb;
  } else if (Math.abs(height) > halfLength) return undefined;

  if (share !== 0) {
    // The endless cylinder is met where the line's shadow along the axis meets a disk.
    const disk: IPhysicalShapeRaySpan | undefined = spanSphere(
      beside,
      { x: across.x / share, y: across.y / share, z: across.z / share },
      ZERO,
      radius,
    );
    if (disk === undefined) return undefined;
    if (disk.enter / share > enter) {
      enter = disk.enter / share;
      normal = disk.normal;
    }
    leave = Math.min(leave, disk.leave / share);
  } else if (length(beside) > radius) return undefined;
  return enter > leave ? undefined : { enter, leave, normal };
}
