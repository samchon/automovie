import type { IRelationCoordinates } from "./IRelationCoordinates";
import type { IRelationLack } from "./IRelationLack";
import type { IRelationPair } from "./IRelationPair";
import type { IRigBox } from "./IRigBox";

/** Pairs of one relation that the same coordinates move. */
export interface IRelationGroup {
  readonly pairs: readonly IRelationPair[];
  readonly coordinates: IRelationCoordinates;
  /** The box of their values, or why there is none. */
  readonly box: IRigBox | IRelationLack;
}
