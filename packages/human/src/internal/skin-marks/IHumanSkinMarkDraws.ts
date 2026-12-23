/** Growing columns of one field's marks before they are frozen, one entry per mark. */
export interface IHumanSkinMarkDraws {
  /** Low and high word of the material address of the holding triangle. */
  address: number[];

  /** Draw index in the field's stream. */
  ordinal: number[];

  /** Holding triangle. */
  triangle: number[];

  /** Three barycentric weights in the mesh's corner order. */
  weights: number[];

  /** Rest centre, metres. */
  centre: number[];

  /** Radius, millimetres. */
  radius: number[];

  /** Share of the field's contrast, in `(0, 1]`. */
  share: number[];

  /** Place of the mark in the outline noise, three values; empty for round marks. */
  outline: number[];
}
