import type { IQuadraticData } from "../IQuadraticData";
import type { prepareKktFactor } from "../prepareKktFactor";
import type { ISparseQuadraticNumeric } from "./ISparseQuadraticNumeric";

/** Own the graph and most recent numeric factor for one conic row pattern. */
export interface ISparseQuadraticConic {
  active: Uint8Array;
  data: IQuadraticData;
  /** Original CSC slots, bitwise complemented for lower-bound entries. */
  sources: Int32Array;
  factor: ReturnType<typeof prepareKktFactor>;
  numeric?: ISparseQuadraticNumeric;
  bScratch?: Float64Array;
  stateBuffer?: Float64Array;
}
