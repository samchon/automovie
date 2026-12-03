/** Visible environment element carrying the planting. */
export interface IAutoMoviePlantingSupportElement {
  /** Discriminator. */
  kind: "element";

  /** Element id inside the owning environment. */
  element: string;
}
