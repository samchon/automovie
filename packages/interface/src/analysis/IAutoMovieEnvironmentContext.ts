import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieContextOccluder } from "./IAutoMovieContextOccluder";
import type { IAutoMovieEnvironmentInstant } from "./IAutoMovieEnvironmentInstant";
import type { IAutoMovieReferenceGround } from "./IAutoMovieReferenceGround";

/**
 * The read-only world a building is analysed against.
 *
 * Its occluders block rays but are never owned by the building.
 */
export interface IAutoMovieEnvironmentContext {
  /** Schema version. */
  version: 1;

  /** Non-blank stable context id, never equal to a building-owned id. */
  id: string;

  /** All authored dimensions are measured in metres. */
  units: "meter";

  /**
   * World north; finite and non-zero, need not be normalized. Must not be
   * parallel to the ground's up.
   */
  north: IAutoMovieVector3;

  /** Datum plane every sky ray is measured against. */
  ground: IAutoMovieReferenceGround;

  /** Declared instants with unique ids, strictly increasing in `time`. */
  instants: IAutoMovieEnvironmentInstant[];

  /** Neighbouring masses that block light; read-only, never owned geometry. */
  occluders: IAutoMovieContextOccluder[];
}
