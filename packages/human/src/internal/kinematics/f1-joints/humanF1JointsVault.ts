import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanF1PlacementPoints } from "../../native-body/f1-placement/humanF1PlacementPoints";

/** The path of the vault cutter (`AutoMovieHumanF1Vault`, a constructed form outside the body), as `FamilyConicBody.ts` laid it (`VAULT`); points of the thorax. */
export const humanF1JointsVault: AutoMovieVector3Tuple[] =
  humanF1PlacementPoints("vault");
