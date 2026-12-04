import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineSweepRotation } from "../../../geometry/AutoMovieEngineSweepRotation";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";

/*
 * Frame helpers the entity-agnostic spatial kernels share: placing a local
 * point, reading a frame's heading and building the rotations a heading and a
 * ground normal give. The canonical frame has `+Y` up and `+Z` forward; a
 * heading is the angle about `+Y` from `+Z` toward `+X`.
 */
export namespace spatialFrame {
  /*
   * A reader of a local point placed by a transform: scaled, rotated, then
   * translated, as IAutoMovieTransform composes. A caller may reuse its output
   * record when it only needs the coordinates for the duration of the read.
   */
  export function preparePoint(
    frame: IAutoMovieTransform,
    out?: IAutoMovieVector3,
  ): (local: IAutoMovieVector3) => IAutoMovieVector3 {
    return (local: IAutoMovieVector3): IAutoMovieVector3 => {
      const placed: IAutoMovieVector3 = out ?? { x: 0, y: 0, z: 0 };
      placed.x = local.x * frame.scale.x;
      placed.y = local.y * frame.scale.y;
      placed.z = local.z * frame.scale.z;
      AutoMovieEngineQuaternion.rotateVectorInto(
        frame.rotation,
        placed,
        placed,
      );
      placed.x += frame.translation.x;
      placed.y += frame.translation.y;
      placed.z += frame.translation.z;
      return placed;
    };
  }

  /*
   * A rotation's heading, radians: the angle of its forward axis's plan
   * projection about `+Y` from `+Z` toward `+X`. A forward axis pointing
   * straight up or down has no plan projection and reads heading 0.
   */
  export function heading(rotation: IAutoMovieQuaternion): number {
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      FORWARD,
    );
    return Math.atan2(forward.x, forward.z);
  }

  /*
   * The rotation of a heading about `+Y`, radians.
   */
  export function yaw(radians: number): IAutoMovieQuaternion {
    return { x: 0, y: Math.sin(radians / 2), z: 0, w: Math.cos(radians / 2) };
  }

  /*
   * The rotation whose up is an upward unit normal and whose forward lies in
   * the normal's plane with exactly the given plan heading, radians.
   *
   * Forward is `(sin h, f_y, cos h)` normalised, with `f_y` chosen so it is
   * perpendicular to the normal; its plan projection therefore keeps the
   * heading exactly, which the least rotation from `+Y` would not. The left
   * axis completes the right-handed basis, `X = Y × Z`.
   */
  export function prepareOnPlane(
    heading: number,
  ): (normal: IAutoMovieVector3) => IAutoMovieQuaternion {
    const sx: number = Math.sin(heading);
    const cz: number = Math.cos(heading);
    return (normal: IAutoMovieVector3): IAutoMovieQuaternion => {
      const fy: number = -(normal.x * sx + normal.z * cz) / normal.y;
      const norm: number = Math.hypot(sx, fy, cz);
      const zx: number = sx / norm;
      const zy: number = fy / norm;
      const zz: number = cz / norm;
      const basis: number[] = [
        normal.y * zz - normal.z * zy,
        normal.z * zx - normal.x * zz,
        normal.x * zy - normal.y * zx,
        normal.x,
        normal.y,
        normal.z,
        zx,
        zy,
        zz,
      ];
      const out: number[] = [0, 0, 0, 1];
      AutoMovieEngineSweepRotation.fromBasis(basis, 0, 3, 6, out, 0);
      return { x: out[0]!, y: out[1]!, z: out[2]!, w: out[3]! };
    };
  }

  /*
   * World forward.
   */
  const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
}
