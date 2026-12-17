import type { IHumanBodyWeightRows } from "./IHumanBodyWeightRows";

/** A decoded body weight source. Its own rows index the source's `palette`. */
export interface IHumanBodyWeightTemplate extends IHumanBodyWeightRows {
  /** Xyz triples in metres. */
  readonly positions: Float32Array;

  /** Triangle indices. */
  readonly indices: number[];

  /** The rows as stored, by the template's own joints. */
  readonly joints: IHumanBodyWeightRows;
}
