import type { PartMeasure } from "./PartMeasure";

/** A right-handed unit quaternion `[x, y, z, w]` from a part's own axes to those of the model. */
export type PartTurn = readonly [PartMeasure, PartMeasure, PartMeasure, PartMeasure];
