import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { humanMaterialPathMap } from "../../kinematics/material-path/humanMaterialPathMap";
import { humanPathRunsIdentity } from "../../kinematics/path-runs/humanPathRunsIdentity";

/**
 * Whether a family's runs at the person are the reference's, number for number: its path is then the placed path itself.
 */
export function humanF1NativePathUnchanged(
  prior: IAutoMovieHumanConicLoft.IFamily,
  placed: IAutoMovieHumanConicLoft.IFamily,
): boolean {
  return humanMaterialPathMap(prior, placed) === humanPathRunsIdentity;
}
