import type { IAutoMovieResult } from "@automovie/interface";

import type { IAutoMovieCoreMotionChainWave } from "../../motion/evaluation/IAutoMovieCoreMotionChainWave";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

export type IWaveResult =
  | IAutoMovieResult.ISuccess<
      IAutoMovieCoreMotionChainWave.IPrepared,
      never
    >
  | IKernelRefusal<IAutoMovieCoreMotionChainWave.RefusalKind>;
