/** A closed or open surface beside the skin of the body, and what carries it. */
export interface IHumanSkinPiece {
  /** Name of the part, unique in the skin. */
  readonly name: string;

  /** Places at rest in the space of the skin, `[x, y, z, ...]`, metres. */
  readonly positions: readonly number[];

  /** Triangles, three vertices each. */
  readonly indices: readonly number[];

  /** Link that carries the piece. */
  readonly joint: string;

  /** Id of its material in the model. */
  readonly material: string;

  /**
   * Name of the chain of links that the piece bends with, which hangs from `joint`. Without it the
   * piece is rigid.
   */
  readonly chain?: string;
}
