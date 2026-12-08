import type { IAutoMovieHumanArmF1Lines } from "@automovie/interface";

import type { IHumanContourSleeveParams } from "../../limbs/contour-sleeve/IHumanContourSleeveParams";
import { buildHumanContourSleeve } from "../../limbs/contour-sleeve/buildHumanContourSleeve";

/**
 * Default mm-to-metre handedness chart conversion (`unitScale = 0.001`,
 * `zSign = -1`) for fixed-ring sleeve tessellation.
 */
const DEFAULT_SLEEVE_PARAMS: IHumanContourSleeveParams = {
  unitScale: 0.001,
  zSign: -1,
};

/**
 * Tessellate the contour walks between the shared proximal and distal rings,
 * delegating to the general `buildHumanContourSleeve` builder.
 */
export function humanArmF1LinesSleeve(
  shoulder: IAutoMovieHumanArmF1Lines.IFixedRing,
  rows: readonly IAutoMovieHumanArmF1Lines.IFixedRing[],
  wrist: IAutoMovieHumanArmF1Lines.IFixedRing,
  params: IHumanContourSleeveParams = DEFAULT_SLEEVE_PARAMS,
): IAutoMovieHumanArmF1Lines.IFixedMesh {
  return buildHumanContourSleeve(shoulder, rows, wrist, params);
}
