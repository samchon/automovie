/** A template laid on a skin. */
export interface IHumanBodyTemplateFit {
  /** The template's vertices on the skin, xyz triples in body metres. */
  readonly positions: Float64Array;

  /** Their unit normals. */
  readonly normals: Float64Array;

  /** Stiffnesses solved. */
  readonly stages: number;
}
