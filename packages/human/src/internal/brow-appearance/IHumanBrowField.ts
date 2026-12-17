import type { IHumanBrowBinding } from "./IHumanBrowBinding";

/** One generation's width-dependent skin paint, before tint and density. */
export interface IHumanBrowField {
  readonly vertices: Uint32Array;
  readonly envelope: Float64Array;
  readonly direction: IHumanBrowBinding["direction"];
}
