import type { IPreparedPostureLaid } from "../prepared-track-sampling/IPreparedPostureLaid";

import type { IHumanEvaluated } from "./IHumanEvaluated";

/**
 * What the tracks so far show at a second.
 */
export interface IRead extends IHumanEvaluated {
  /** What each posture track laid, by its slot. */
  laid: readonly (IPreparedPostureLaid | undefined)[];
}
