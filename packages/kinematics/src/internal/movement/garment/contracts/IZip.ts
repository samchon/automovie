import type { IContact } from "./IContact";

/** Travel in material metres from the first tooth, in either direction. */
export interface IZip extends IContact {
  readonly type: "zip";
  readonly travel: number;
  /** Previously displayed particles at the instant of grip, if distinct from this step. */
  readonly entry?: ArrayLike<number>;
}
