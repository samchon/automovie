import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanJointAxes } from "../humanoid-rom/IHumanJointAxes";
import type { IHumanRestAngles } from "../humanoid-rom/IHumanRestAngles";
import type { IHumanSkeleton } from "./IHumanSkeleton";

/** The joints of a registered skin as it is bound. */
export interface IHumanDerivedSkinRig {
  /** The bones in parent-before-child order, metres. */
  skeleton: Pick<IHumanSkeleton, "id" | "bones" | "follows">;

  /** Clinical joint axes keyed by humanoid bone (matching `skeleton.bones`). */
  jointAxes: Partial<Record<string, IHumanJointAxes>>;

  /** Clinical rest frames keyed by humanoid bone (empty when rest is neutral). */
  restFrames: Partial<Record<string, IHumanRestAngles>>;

  /** Rest world positions of the bones in body metres. */
  jointPositions: ReadonlyMap<string, AutoMovieVector3Tuple>;
}
