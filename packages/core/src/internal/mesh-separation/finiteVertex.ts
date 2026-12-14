import type { IAutoMovieVector3 } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Detect overflow after conversion to the measured representation. */
export function finiteVertex(p: IAutoMovieVector3): boolean {
  return !(
    overflowsBinary64(p.x) ||
    overflowsBinary64(p.y) ||
    overflowsBinary64(p.z)
  );
}
