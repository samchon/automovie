import type { IAutoMovieSoftAnchorBindingActorBone } from "./IAutoMovieSoftAnchorBindingActorBone";
import type { IAutoMovieSoftAnchorBindingNode } from "./IAutoMovieSoftAnchorBindingNode";

/** Moving subject-local point driving one soft anchor. */
export type IAutoMovieSoftAnchorBinding =
  | IAutoMovieSoftAnchorBindingNode
  | IAutoMovieSoftAnchorBindingActorBone;
