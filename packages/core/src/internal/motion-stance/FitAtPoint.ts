import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieCoreMotionFoothold } from "../../motion/evaluation/AutoMovieCoreMotionFoothold";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

/** Admit a sole against the terrain at one plan position. */
export type FitAtPoint = (x: number, z: number) =>
  | IAutoMovieResult.ISuccess<AutoMovieCoreMotionFoothold.IFoothold, never>
  | IKernelRefusal<AutoMovieCoreMotionFoothold.RefusalKind>;
