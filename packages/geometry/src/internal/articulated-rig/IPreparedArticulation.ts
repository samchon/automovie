import type { IAutoMovieTransform } from "@automovie/interface";

import type { IArticulatedJoint } from "./IArticulatedJoint";

/** One admitted owned link. */
export interface IPreparedArticulation<Bone extends string> {
  /** The link's name. */
  bone: Bone;

  /** Its parent's name; null at the root. */
  parent: Bone | null;

  /** Its admitted rest frame relative to the parent. */
  rest: IAutoMovieTransform;

  /** Its admitted joint. */
  joint: IArticulatedJoint;
}
