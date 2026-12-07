import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IRomReport } from "./IRomReport";

/*
 * A swing-twist gate's faults of one rotation, reported in order.
 */
export type IRomGate = (
  rotation: IAutoMovieQuaternion,
  report: IRomReport,
) => void;
