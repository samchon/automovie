import type { IRelationMeasure } from "./IRelationMeasure";
import type { IRelationPiece } from "./IRelationPiece";

/** Two pieces of a relation with what they keep to each other. */
export interface IRelationPair {
  readonly type: "apart" | "inside" | "measured";
  readonly a: IRelationPiece;
  readonly b: IRelationPiece;
  /** Metres between the solids. */
  readonly gap: number;
  /** Metres that the drawn surfaces take away from the distance of the solids. */
  readonly drawn: number;
  /** Set for a pair that is measured. */
  readonly measure: IRelationMeasure | null;
}
