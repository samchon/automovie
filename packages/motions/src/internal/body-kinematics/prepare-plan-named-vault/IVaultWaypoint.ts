import type { IAutoMovieVector3 } from "@automovie/interface";

import type { VaultPhase } from "./VaultPhase";

/** One toe waypoint in a transfer between vault stances. */
export interface IVaultWaypoint {
  /** Event emitted when the foot reaches this point. */
  name: string;
  /** Fraction of the swing from lift to landing. */
  share: number;
  /** Toe position in the crossing frame, in metres. */
  point: IAutoMovieVector3;
  /** Which joints guide this part of the swing. */
  phase: VaultPhase;
}
