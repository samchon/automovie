import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { IRelationAsk } from "./IRelationAsk";
import type { IRelationPiece } from "./IRelationPiece";

/** One relation with everything that its proof reads. */
export interface IRelationTask {
  readonly rig: IAutoMovieResolvedRig;
  readonly ask: IRelationAsk;
  /** The range of each coordinate, narrowed by the request. */
  readonly ranges: readonly IAutoMovieRigRange[];
  /** The links of the rig, then the pieces. */
  readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
  /** The number of each piece among them. */
  readonly numbers: ReadonlyMap<IRelationPiece, number>;
}
