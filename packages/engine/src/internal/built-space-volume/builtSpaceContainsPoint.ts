import type {
  IAutoMovieBuiltSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBuiltSpaceContainment } from "./prepareBuiltSpaceContainment";

/**
 * Test a world point against one space's declared volume.
 *
 * Use world metres. Boundary points count within the cell-plane or
 * mesh-winding tolerance. Unstated volumes are empty. A shell's inward-wound
 * voids cancel the outer winding.
 */
export function builtSpaceContainsPoint(
  space: IAutoMovieBuiltSpace,
  point: IAutoMovieVector3,
): boolean {
  return prepareBuiltSpaceContainment(space)(point);
}
