import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFoldedLimb } from "./IHumanFoldedLimb";

/**
 * State the two limbs of a hinge in a pose that bends it alone.
 *
 * @param open The bones of the hinge in the rest pose: of the limb that turns and of the one it hangs on.
 * @param bent The turned limb's bone in the pose. The other one stays where it was.
 * @param end Place in the rest pose to which the turned limb's bone runs. Without it the limb goes on in the line of the other one.
 * @returns The turned limb and the other one, or null where the hinge has not turned.
 */
export function foldHumanLimbs(
  open: readonly [turned: IAutoMovieResolvedBone, other: IAutoMovieResolvedBone], bent: IAutoMovieResolvedBone, end?: IAutoMovieVector3,
): readonly [IHumanFoldedLimb, IHumanFoldedLimb] | null {
  const at = ({ x, y, z }: IAutoMovieVector3): AutoMovieVector3Tuple => [
    x,
    y,
    z,
  ];
  const joint: AutoMovieVector3Tuple = at(open[0].worldPosition);
  const other: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.sub(at(open[1].worldPosition), joint),
  );
  if (!other) return null;
  const line: AutoMovieVector3Tuple = (end &&
    AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(at(end), joint))) ??
    AutoMovieGeometrySolidVector.scale(other, -1);
  const { x, y, z, w }: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    bent.worldRotation,
    AutoMovieGeometryQuaternion.inverse(open[0].worldRotation),
  );
  // The turn about this axis goes from 0 to 180 degrees.
  const axis: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    w < 0 ? [-x, -y, -z] : [x, y, z],
  );
  if (!axis) return null;
  const own: AutoMovieVector3Tuple = at(
    AutoMovieGeometryQuaternion.rotateVector({ x, y, z, w }, { x: line[0], y: line[1], z: line[2] }),
  );
  const [normal, rest]: (AutoMovieVector3Tuple | null)[] = [
    AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(own, other)),
    AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(line, other)),
  ];
  const inward: readonly (AutoMovieVector3Tuple | null)[] = [
    AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(axis, own)),
    AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(other, axis)),
  ];
  if (!normal || !rest || !inward[0] || !inward[1]) return null;
  return [
    { joint, axis, along: own, restAlong: line, inward: inward[0], normal, rest },
    {
      joint,
      axis,
      along: other,
      restAlong: other,
      inward: inward[1],
      normal: AutoMovieGeometrySolidVector.scale(normal, -1),
      rest: AutoMovieGeometrySolidVector.scale(rest, -1),
    },
  ];
}
