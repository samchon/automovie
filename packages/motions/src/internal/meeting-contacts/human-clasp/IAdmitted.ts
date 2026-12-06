import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import type { IPhalanx as IHumanClaspClearancePhalanx } from "../human-clasp-clearance/IPhalanx";
import { prepareForearm as humanClaspClearancePrepareForearm } from "../human-clasp-clearance/prepareForearm";

/**
 * An admitted fit with its digits' phalanges and its forearm's collider.
 */
export type IAdmitted = {
  reach: IAutoMovieMotionHumanGrasp.IReach;
  digits: readonly IHumanClaspClearancePhalanx[];
  forearm: ReturnType<ReturnType<typeof humanClaspClearancePrepareForearm>>;
};
