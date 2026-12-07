import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import type { StorageMechanismsBuilder } from "./StorageMechanismsBuilder";
import type { StorageMechanismsDimensions } from "./StorageMechanismsDimensions";

/**
 * A started construction: its builder and its drawn dimensions.
 */
export interface IStorageMechanismsDrawn<
  Id extends AutoMovieArchetypeStorage.Affordance,
> {
  /**
   * The model-space builder for the selected contact ids.
   */
  builder: StorageMechanismsBuilder<Id>;

  /**
   * The drawn and fixed dimensions in the family's recorded units.
   */
  d: StorageMechanismsDimensions;
}
