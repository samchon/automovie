import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { sameFrame } from "./sameFrame";

/** Compare the displayed carriers, allowing both quaternion representatives. */
export function sameJointFrames(
  a: ReadonlyMap<string, Frame>,
  b: ReadonlyMap<string, Frame>,
): boolean {
  if (a.size !== b.size) return false;
  for (const [name, frame] of a) {
    const other = b.get(name);
    if (!other || !sameFrame(frame, other)) return false;
  }
  return true;
}
