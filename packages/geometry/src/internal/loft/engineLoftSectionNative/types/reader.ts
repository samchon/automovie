import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewChain } from "../../../../geometry/loft/IAutoMovieViewChain";
import { AutoMovieGeometryViewChain } from "../../../../geometry/surface/AutoMovieGeometryViewChain";
import type { Reader } from "../Reader";

/** Admit the jet reader of field inputs. */
export function reader(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieResult<Reader, IAutoMovieGeometryError, null> {
  return AutoMovieGeometryViewChain.jets(input);
}
