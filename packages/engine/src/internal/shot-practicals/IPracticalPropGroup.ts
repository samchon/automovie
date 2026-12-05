import type { IAutoMovieClip } from "@automovie/interface";

import type { IPracticalLightPlan } from "./IPracticalLightPlan";

/** The admitted practical light bindings that ride one staged prop. */
export interface IPracticalPropGroup {
  /** The object clips that move the prop, in shot order. */
  clips: IAutoMovieClip[];

  /** The admitted bindings, in source order. */
  plans: IPracticalLightPlan[];
}
