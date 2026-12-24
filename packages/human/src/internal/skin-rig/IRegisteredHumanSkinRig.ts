import type {
  AutoMovieSkinJoint,
  IAutoMovieModelProducts,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";

export interface IRegisteredHumanSkinRig extends Pick<
  IHumanDerivedSkinRig,
  "skeleton" | "jointPositions"
> {
  /** The performance's skeleton of the same bones, in its own rest pose. */
  readonly humanoid: IAutoMovieSkeleton;

  readonly bindings: ReadonlyMap<AutoMovieSkinJoint, IAutoMovieModelProducts.IBindJoint>;
}
