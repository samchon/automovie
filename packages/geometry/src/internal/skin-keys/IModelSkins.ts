import type { IAutoMovieMesh, IAutoMovieModel, IAutoMovieSkinTrack } from "@automovie/interface";

import type { IPosedRig } from "../rig-pose/IPosedRig";
import type { IPreparedRigPoser } from "../rig-pose/IPreparedRigPoser";
import type { IRigPoser } from "../rig-pose/IRigPoser";
import type { IRigDependency } from "../rig-pose/IRigDependency";
import type { ITargetShare } from "../rig-pose/ITargetShare";
import type { IModelSkin } from "./IModelSkin";

/** The skins of a model whose rest surface changes with the pose. */
export interface IModelSkins {
  /** Original immutable inputs for an explicitly requested shape edit. */
  readonly binding?: {
    readonly source: Pick<IAutoMovieModel, "rig" | "outputs">;
    readonly poser: IPreparedRigPoser;
    readonly rest: IModelSkin["rest"];
    /** Reuse the rig's numbering for a wearer that needs no solver of its own. */
    readonly dependencies?: (
      mesh: IAutoMovieMesh,
      shares: readonly (readonly ITargetShare[])[],
    ) => IRigDependency;
  };

  /** The rig of the model. It is `null` when the model has none, and then no skin is solved. */
  readonly poser: IRigPoser | null;

  /** The skins in the order of their parts. */
  readonly skins: readonly IModelSkin[];

  /** Ids of the parts that ask for a solve and follow a link that the rig does not have. They stay at rest. */
  readonly lost: readonly string[];

  /** Solve all skins at one pose, each as a track with one key at the second 0. */
  readonly solve: (posed: IPosedRig) => readonly IAutoMovieSkinTrack[];
}
