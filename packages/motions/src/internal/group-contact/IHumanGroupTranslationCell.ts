/** One polynomial cell of a translation curve: its origin second and each axis's power coefficients. */
export interface IHumanGroupTranslationCell {
  /** The cell's first second on the film clock. */
  origin: number;

  /** Per axis, the coefficients of `t - origin` from the constant term up. */
  axes: readonly (readonly number[])[];
}
