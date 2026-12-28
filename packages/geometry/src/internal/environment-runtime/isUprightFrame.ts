import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { rotateVector } from "../rotation/quaternion/rotateVector";

const WORLD_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Whether a rigid frame's local `+Y` aligns with world `+Y` within binary64 weld tolerance. */
export function isUprightFrame(frame: IAutoMovieRigidTransform): boolean {
  const up: IAutoMovieVector3 = rotateVector(frame.rotation, WORLD_UP);
  const tol: number = weldDistance(1);
  return up.y > 0 && Math.abs(up.x) <= tol && Math.abs(up.z) <= tol;
}

export namespace isUprightFrame {
  /** Return the unit `+Y` up direction of a rigid frame in world coordinates. */
  export function up(frame?: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return frame ? rotateVector(frame.rotation, WORLD_UP) : WORLD_UP;
  }

  /**
   * Shortest-arc unit quaternion turning the departure layer's `+Y` up vector into
   * the arrival layer's `+Y` up vector. Returns `undefined` when both layers share
   * the same up direction within tolerance so upright links stay unchanged.
   */
  export function upTurn(
    fromFrame?: IAutoMovieRigidTransform,
    toFrame?: IAutoMovieRigidTransform,
  ): IAutoMovieQuaternion | undefined {
    const a: IAutoMovieVector3 = up(fromFrame);
    const b: IAutoMovieVector3 = up(toFrame);
    const dot: number = a.x * b.x + a.y * b.y + a.z * b.z;
    const tol: number = weldDistance(1);
    if (dot >= 1 - tol) return undefined;
    if (dot <= -1 + tol) {
      const rx: number = Math.abs(a.x) < 0.9 ? 1 : 0;
      const rz: number = Math.abs(a.x) < 0.9 ? 0 : 1;
      const cx: number = a.y * rz;
      const cy: number = a.z * rx - a.x * rz;
      const cz: number = -a.y * rx;
      const len: number = hypotBinary64(cx, cy, cz);
      return { x: cx / len, y: cy / len, z: cz / len, w: 0 };
    }
    const cx: number = a.y * b.z - a.z * b.y;
    const cy: number = a.z * b.x - a.x * b.z;
    const cz: number = a.x * b.y - a.y * b.x;
    const w: number = 1 + dot;
    const len: number = hypotBinary64(cx, cy, cz, w);
    return { x: cx / len, y: cy / len, z: cz / len, w: w / len };
  }

  /** Principal rotation angle of a unit quaternion in degrees, in `[0, 180]`. */
  export function angleDeg(q: IAutoMovieQuaternion): number {
    const clamped: number = Math.min(1, Math.abs(q.w));
    return 2 * acosBinary64(clamped) * RAD2DEG;
  }
}
