/** One mark of a trunk or a limb, with its lengths in millimetres. */
export interface IHumanMark {
  /** What the mark is made of. */
  readonly tissue: "bone" | "muscle" | "fat" | "fold";
  /** Share of the size that the tissue goes by, always positive. */
  readonly height: number;
  /** Breadth of the bone. No other tissue reads it. */
  readonly bone: number;
  /** Mean radius of the skin at the place. */
  readonly radius: number;
  /** Thickness of the fat under the skin at the place. */
  readonly layer: number;
  /** Half of the mark's narrower side. */
  readonly half: number;
}
