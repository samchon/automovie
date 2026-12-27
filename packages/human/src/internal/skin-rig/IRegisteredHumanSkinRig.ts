import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IHumanSkinPivot } from "../skin-weights/IHumanSkinPivot";
import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanSkeleton } from "./IHumanSkeleton";

export interface IRegisteredHumanSkinRig extends Pick<
  IHumanDerivedSkinRig,
  "jointPositions"
> {
  /** The bones of the bound skin. */
  readonly skeleton: Pick<IHumanSkeleton, "id" | "bones">;

  /** The performance's skeleton of the same bones, in its own rest pose. */
  readonly humanoid: Pick<IHumanSkeleton, "bones">;

  readonly bindings: ReadonlyMap<string, IAutoMovieModelProducts.IBindJoint>;

  /** The joints that share one bone of the skeleton and turn apart from each other, in the posture of the skin. */
  readonly pivots: readonly IHumanSkinPivot[];
}
