import type { IAutoMovieMotionHumanMutual } from "@automovie/interface";

import type { MotionInventory } from "../../motions/package/MotionInventory";

/** The action names used to display a scene's source. */
export interface ISceneChainNames {
  /** The prepared template and any fixed parameters for each action. */
  rows: Record<string, MotionInventory.ISource>;

  /** The ordinary acts selected by each shared scene action, in order. */
  mutuals: readonly (readonly ISharedAct[] | null)[];
}

interface ISharedAct {
  subject: string;

  /** The occurrence's id, which the other parts name. */
  id: string;

  /** The part the subject plays. */
  role: string;

  act: IAutoMovieMotionHumanMutual.IAct;
}
