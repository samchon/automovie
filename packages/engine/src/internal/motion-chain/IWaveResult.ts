import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import type { IAutoMovieEngineMotionChainWave } from "../../motion/IAutoMovieEngineMotionChainWave";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

export type IWaveResult =
  | IAutoMovieMotionPreparationSuccess<
      IAutoMovieEngineMotionChainWave.IPrepared
    >
  | IAutoMovieEngineRefusal<IAutoMovieEngineMotionChainWave.RefusalKind>;
