import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { IRelationCoordinates } from "./IRelationCoordinates";
import type { IRelationPair } from "./IRelationPair";
import type { IRigBox } from "./IRigBox";

/** What is known of one pair of a relation. */
export interface IRelationFinding {
  readonly pair: IRelationPair;
  readonly coordinates: IRelationCoordinates;
  /** The box over which it was proven, or `null` when none could be made. */
  readonly box: IRigBox | null;
  /** The change of each parameter that no longer moves the parts by a share of the slack. */
  readonly resolution: Float64Array;
  /** The answer of the proof, or `null` when it was not asked. */
  readonly answer: AutoMoviePhysicsClearanceProof.IAnswer | null;
  /** Whether the poses were used up. */
  readonly spent: boolean;
  /** Whether something of the rig or of the request is missing, so that no proof could be asked. */
  readonly untested: boolean;
  /** Why there is no answer of the proof, else `null`. */
  readonly doubt: string | null;
}
