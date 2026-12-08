import type {
  IAutoMovieMotionConveyor,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSweepRotation } from "../../geometry/AutoMovieEngineSweepRotation";

/** Use the local basis X = axis, Z = tangent and Y = Z × X. */
export function prepareOrientation(
  orientation: IAutoMovieMotionConveyor.IOrientation,
): (step: IAutoMovieVector3, span: number) => IAutoMovieQuaternion {
  if (orientation.type === "level") {
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    return (): IAutoMovieQuaternion => identity;
  }
  const axis: IAutoMovieVector3 = orientation.axis;
  return (step: IAutoMovieVector3, span: number): IAutoMovieQuaternion => {
    const zx: number = step.x / span;
    const zy: number = step.y / span;
    const zz: number = step.z / span;
    const basis: number[] = [
      axis.x,
      axis.y,
      axis.z,
      zy * axis.z - zz * axis.y,
      zz * axis.x - zx * axis.z,
      zx * axis.y - zy * axis.x,
      zx,
      zy,
      zz,
    ];
    const out: number[] = [0, 0, 0, 1];
    AutoMovieEngineSweepRotation.fromBasis(basis, 0, 3, 6, out, 0);
    return { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! };
  };
}
