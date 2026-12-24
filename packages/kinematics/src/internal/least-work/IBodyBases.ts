import type { IBaseUse } from "./IBaseUse";

/** What the bases of one body say, by what they say it of, each list in order of its begin. */
export interface IBodyBases {
  /** By number of the coordinate. */
  readonly coordinates: readonly (readonly IBaseUse[])[];

  /** Place of the root in the world. */
  readonly place: readonly IBaseUse[];

  /** Attitude of the root in the world. */
  readonly attitude: readonly IBaseUse[];
}
