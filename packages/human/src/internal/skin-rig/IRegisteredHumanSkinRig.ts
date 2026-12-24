import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";
import type { IHumanSkeleton } from "./IHumanSkeleton";

export interface IRegisteredHumanSkinRig extends Pick<IHumanDerivedSkinRig, "jointPositions"> {
  /** The bones of the bound skin. */
  readonly skeleton: Pick<IHumanSkeleton, "id" | "bones">;

  /** The performance's skeleton of the same bones, in its own rest pose. */
  readonly humanoid: Pick<IHumanSkeleton, "bones">;

  readonly bindings: ReadonlyMap<string, IAutoMovieModelProducts.IBindJoint>;
}
