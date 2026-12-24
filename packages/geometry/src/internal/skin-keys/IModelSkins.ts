import type { IAutoMovieSkinTrack } from "@automovie/interface";

import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IRigPoser } from "../rig-pose/IRigPoser";
import type { IModelSkin } from "./IModelSkin";

/** The skins of a model whose rest surface changes with the pose. */
export interface IModelSkins {
  /** The rig of the model. It is `null` when the model has none, and then no skin is solved. */
  readonly poser: IRigPoser | null;

  /** The skins in the order of their parts. */
  readonly skins: readonly IModelSkin[];

  /** Ids of the parts that ask for a solve and follow a link that the rig does not have. They stay at rest. */
  readonly lost: readonly string[];

  /** Solve all skins at one pose, each as a track with one key at the second 0. */
  readonly solve: (posed: IPosedRig) => readonly IAutoMovieSkinTrack[];
}
