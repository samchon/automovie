import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { HALF } from "../model-laws/HALF";
import { EQUINE_STIRRUP_TREAD } from "./EQUINE_STIRRUP_TREAD";

/**
 * One coarse round stock section with the thickness of the existing tread.
 */
export const EQUINE_STIRRUP_STEEL_RADIUS: number =
  AutoMovieCoreModelCompiler.derive(HALF, { a: EQUINE_STIRRUP_TREAD.thickness });
