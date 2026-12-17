import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IConstructionDensity } from "./IConstructionDensity";
import type { IConstructionDifferential } from "./IConstructionDifferential";
import type { IConstructionFieldRequest } from "./IConstructionFieldRequest";

/** Evaluate one immutable chart sample against a prepared field generation. */
export type IConstructionFieldProbe = (
  input: IConstructionFieldRequest,
) => IAutoMovieResult<IConstructionDensity | IConstructionDifferential, IAutoMovieGeometryError, null>;
