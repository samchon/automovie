import type { IAutoMovieJoint, IAutoMovieVector3 } from "@automovie/interface";

/** A joint's axis; a revolute joint's, `+X` for any other. */
export function axis(joint: IAutoMovieJoint): IAutoMovieVector3 {
  return joint.type === "revolute" ? joint.axis : { x: 1, y: 0, z: 0 };
}
