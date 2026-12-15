import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { AutoMovieCoreViewChain } from "../../../../geometry/surface/AutoMovieCoreViewChain";
import type { Reader } from "../Reader";

/** Admit the jet reader of field inputs. */
export function reader(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieResult<Reader, IAutoMovieGeometryError, null> {
  return AutoMovieCoreViewChain.jets(input);
}
