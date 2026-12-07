import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IKneelPhase } from "../IKneelPhase";
import type { prepareKneelPhases } from "../prepareKneelPhases";

export interface IKneelWriteFrame {
  phase: IKneelPhase;
  u: number;
  left: ReturnType<ReturnType<typeof prepareKneelPhases>[number]["feet"]["left"]>;
  right: ReturnType<ReturnType<typeof prepareKneelPhases>[number]["feet"]["right"]>;
  leftWeight: number;
  rightWeight: number;
  fixed: IAutoMovieVector3 | undefined;
}
