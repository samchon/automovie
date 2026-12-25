import type { IAutoMovieSkinFloor } from "@automovie/interface";

import type { IHumanJointFollow } from "../humanoid-rom/IHumanJointFollow";
import type { IHumanBone } from "./IHumanBone";
import type { IHumanHelper } from "./IHumanHelper";

/**
 * The joints of one person by the terms of the clinic, from which `stateHumanSkinRig` makes the
 * rig of the drawn skin.
 *
 * The preparation of the skin reads it for what the anatomy knows of a bone. Nothing that is posed
 * or drawn does.
 */
export interface IHumanSkeleton {
  /** Id of the rig. */
  id: string;

  /** The bones, each after its parent. The first is the root. */
  bones: IHumanBone[];

  /** The girdles that a raised arm takes along, as the skin was bound. */
  follows: IHumanJointFollow[];

  /** The links that only carry skin, each after its parent. */
  helpers: IHumanHelper[];

  /** What the tongue lies on. */
  floors: IAutoMovieSkinFloor[];
}
