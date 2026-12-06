import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import type { AutoMovieEngineMotionFoothold } from "../../motion/AutoMovieEngineMotionFoothold";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

/** Admit a sole against the terrain at one plan position. */
export type FitAtPoint = (x: number, z: number) =>
  | IAutoMovieMotionPreparationSuccess<AutoMovieEngineMotionFoothold.IFoothold>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionFoothold.RefusalKind>;
