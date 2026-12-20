import type { AutoMovieSkinJoint, IAutoMovieModelProducts } from "@automovie/interface";

import type { IHumanDerivedSkinRig } from "./IHumanDerivedSkinRig";

export interface IRegisteredHumanSkinRig extends IHumanDerivedSkinRig {
  readonly bindings: ReadonlyMap<AutoMovieSkinJoint, IAutoMovieModelProducts.IBindJoint>;
}
