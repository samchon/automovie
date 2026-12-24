import type {
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import type { ISwingBounds } from "./ISwingBounds";
import { WIDEST_SWING } from "./WIDEST_SWING";

/**
 * An angle, degrees, that no swing of a ball exceeds.
 *
 * It is never too small and can be too great: a measured border reaches from the axis as far as
 * its pole lies beside it and its widest row beyond, whichever way that row goes.
 *
 * @param bounds What both values of the swing may be alone, at any pose that is asked.
 */
export function widestSwing(
  { axis, border }: IAutoMovieRigJointBall,
  { x, y }: ISwingBounds,
): number {
  const [first, second]: readonly [number, number] = [farthest(x), farthest(y)];
  if (border === undefined)
    return Math.min(Math.max(first, second), WIDEST_SWING);
  const cross = V.cross(axis, border.pole);
  const beside: number = (atan2Binary64(hypotBinary64(cross.x, cross.y, cross.z), V.dot(axis, border.pole)) *
    180) /
    Math.PI;
  const widest: number = border.rows.reduce(
    (most, row) => Math.max(most, row.most),
    0,
  );
  return Math.min(beside + widest, hypotBinary64(first, second), WIDEST_SWING);
}

function farthest({ least, most }: IAutoMovieRigRange): number {
  return Math.min(Math.max(Math.abs(least), Math.abs(most)), WIDEST_SWING);
}
