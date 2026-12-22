import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { ISupportInput } from "./ISupportInput";

/**
 * Read the frame that postures are measured in and the entered tilt in it.
 *
 * A standing body leans from the level. One that lies or sits keeps its own frame.
 */
export function levelEntry({ row, root }: Pick<ISupportInput, "row" | "root">): {
  frame: IAutoMovieRigidTransform; pitch: number; roll: number;
} {
  const forward: IAutoMovieVector3 = Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 });
  if (row.entryBase !== "standing" || (root.rotation.x === 0 && root.rotation.z === 0) || Math.hypot(forward.x, forward.z) === 0)
    return { frame: root, pitch: 0, roll: 0 };
  const rotation: IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(V.heading(forward));
  const tilt: IAutoMovieQuaternion = Q.multiply(Q.inverse(rotation), root.rotation);
  const ahead: IAutoMovieVector3 = Q.rotateVector(tilt, { x: 0, y: 0, z: 1 });
  const pitch: number = Math.atan2(-ahead.y, ahead.z) / Q.DEG2RAD;
  const across: IAutoMovieVector3 = Q.rotateVector(
    Q.multiply(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-pitch), tilt), { x: 1, y: 0, z: 0 });
  return { frame: { position: root.position, rotation }, pitch, roll: Math.atan2(across.y, across.x) / Q.DEG2RAD };
}
