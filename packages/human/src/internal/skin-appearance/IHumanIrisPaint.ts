/** Repainted factors of one prepared eye globe. */
export interface IHumanIrisPaint {
  /** Eye piece name in the prepared skin and its model. */
  readonly name: string;

  /** Three linear RGB factors per globe vertex over the white eye material. */
  readonly factors: Float32Array;
}
