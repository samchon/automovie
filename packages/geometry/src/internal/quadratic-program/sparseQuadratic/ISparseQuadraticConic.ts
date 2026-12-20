import type { IQuadraticData } from "../IQuadraticData";
import type { prepareKktFactor } from "../prepareKktFactor";
import type { ISparseQuadraticNumeric } from "./ISparseQuadraticNumeric";

/** Own the graph and most recent numeric factor for one conic row pattern. */
export interface ISparseQuadraticConic {
  active: Uint8Array;
  data: IQuadraticData;
  /** Original CSC slots, bitwise complemented for lower-bound entries. */
  sources: Int32Array;
  /** Original slots of retained coefficients, omitted when all are used. */
  retained: Int32Array | undefined;
  factor: ReturnType<typeof prepareKktFactor>;
  numeric?: ISparseQuadraticNumeric;
  stateBuffer?: Float64Array;
}
