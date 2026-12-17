/** Linear albedo of one iris category, before fibres and limbal darkening. */
export interface IHumanIrisPalette {
  /** Stroma over the whole iris. */
  readonly stroma: readonly [number, number, number];

  /** Collarette tint blended over the stroma beside the pupil. */
  readonly collarette: readonly [number, number, number];
}
