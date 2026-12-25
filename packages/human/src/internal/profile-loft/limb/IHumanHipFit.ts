/** Sizes of the trunk and the thighs at the hip from which a person's own hip is drawn. */
export interface IHumanHipFit {
  /** Girth that sizes the trunk and the thighs, in millimetres. */
  readonly girth: number;
  /** Depth against breadth of their sections at the hip, as a share of that of the form. */
  readonly ratio: number;
  /** How much farther than in the form those sections stand out of their ellipse. */
  readonly square: number;
}
