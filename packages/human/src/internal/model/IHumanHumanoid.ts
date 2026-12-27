import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IHumanBone } from "../skin-rig/IHumanBone";

/** The T-pose of a person with what the anatomy knows of each joint that moves. */
export interface IHumanHumanoid extends Pick<
  IAutoMovieModelProducts.IHumanoid,
  "joints"
> {
  /** The joints that move, parents first. A digit has the axes of its own bone. */
  readonly bones: readonly IHumanBone[];
}
