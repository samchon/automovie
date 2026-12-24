/** Pigments whose colour comes nearest to a measured one. */
export interface IHumanPigmentFit {
  /** Epidermal melanin volume fraction. */
  readonly melanin: number;

  /** Dermal blood volume fraction. */
  readonly haemoglobin: number;

  /** What is left between both colours, CIELAB units. */
  readonly residual: number;
}
