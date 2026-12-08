import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoints } from "../../native-body/f1-placement/humanF1PlacementPoints";

/**
 * The path of the reference's armpit slit, through the slit's air from under the crease's front to the cusp behind it, as
 * `test/src/reference-conics/FamilyConicBody.ts` laid it (`AXILLA`); points of the thorax, on whose side the slit was read. The figure
 * cuts no slit; the armscye's observers read the reference's slit along it (`FamilyConicAxillaSlit`).
 */
export const humanF1JointsAxilla: AutoMovieVector3Tuple[] =
  humanF1PlacementPoints("axilla");
