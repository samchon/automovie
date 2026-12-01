import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  overflowsBinary64Math,
} from "../../math/internal/overflowsBinary64Math";

/*
 * Whether a vector this code computed is still representable binary64.
 */
export function representableVector(vector: IAutoMovieVector3): boolean {
  return !(
    overflowsBinary64Math(vector.x) ||
    overflowsBinary64Math(vector.y) ||
    overflowsBinary64Math(vector.z)
  );
}
