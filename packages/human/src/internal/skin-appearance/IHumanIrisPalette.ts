/** Linear RGB factors over the white eye material for one iris category. */
export interface IHumanIrisPalette {
  /** Stroma beside the pupil. */
  readonly inner: readonly [number, number, number];

  /** Stroma toward the limbal ring. */
  readonly outer: readonly [number, number, number];

  /** Dark ring at the iris's outer edge. */
  readonly limbus: readonly [number, number, number];
}
