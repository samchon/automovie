import type {
  IAutoMovieCompiledModel,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { rotateVector } from "../rotation/quaternion/rotateVector";

/** Rotate the columns of I, then the rows of R I, to obtain R I R^T. */
export function transformMassProperties(
  properties: IAutoMovieCompiledModel.IMassProperties,
  shift: IAutoMovieRigidTransform,
): IAutoMovieCompiledModel.IMassProperties {
  function check(row: IAutoMovieVector3): IAutoMovieVector3 {
    // Reject overflow before another rotation or translation combines entries.
    if (overflowsBinary64(row.x) || overflowsBinary64(row.y) || overflowsBinary64(row.z))
      throw new RangeError("Invalid transformed mass properties");
    return row;
  }
  const { rotation, position } = shift;
  const center = check(rotateVector(rotation, properties.centerOfMass));
  const centerOfMass = check({
    x: center.x + position.x,
    y: center.y + position.y,
    z: center.z + position.z,
  });
  const { xx, xy, xz, yy, yz, zz } = properties.inertia;
  const a = check(rotateVector(rotation, { x: xx, y: xy, z: xz }));
  const b = check(rotateVector(rotation, { x: xy, y: yy, z: yz }));
  const c = check(rotateVector(rotation, { x: xz, y: yz, z: zz }));
  function row(i: "x" | "y" | "z"): IAutoMovieVector3 {
    return check(rotateVector(rotation, { x: a[i], y: b[i], z: c[i] }));
  }
  const x = row("x"), y = row("y"), z = row("z");
  return {
    mass: properties.mass,
    centerOfMass,
    inertia: { xx: x.x, xy: x.y, xz: x.z, yy: y.y, yz: y.z, zz: z.z },
  };
}
