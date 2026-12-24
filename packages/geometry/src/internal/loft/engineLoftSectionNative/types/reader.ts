import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { AutoMovieGeometryViewChain } from "../../../../geometry/surface/AutoMovieGeometryViewChain";
import type { Reader } from "../Reader";
import type { IAutoMovieViewChain } from "../../../../geometry/loft/IAutoMovieViewChain";

/** Admit the jet reader of field inputs. */
export function reader(
  input: IAutoMovieViewChain.IFieldInput,
): IAutoMovieResult<Reader, IAutoMovieGeometryError, null> {
  return AutoMovieGeometryViewChain.jets(input);
}
