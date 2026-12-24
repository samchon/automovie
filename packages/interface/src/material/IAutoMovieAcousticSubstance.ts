/**
 * What a struck body sounds as, by the measured constants of its substance.
 *
 * The production mixer rings the body as a free bar as long as its model's
 * largest edge, so any substance sounds from its data sheet: steel has a modulus
 * of 200e9 Pa, a density of 7850 kg/m³ and a loss factor near 0.001, and wood
 * along the grain 10e9 Pa, 600 kg/m³ and 0.01.
 */
export interface IAutoMovieAcousticSubstance {
  /** Discriminator. */
  readonly type: "substance";

  /**
   * Young's modulus in pascals. The pitch rises with its square root.
   *
   * @exclusiveMinimum 0
   */
  readonly youngsModulus: number;

  /**
   * Density in kilograms per cubic metre. The pitch falls with its square root.
   *
   * @exclusiveMinimum 0
   */
  readonly density: number;

  /**
   * Loss factor of the vibrating body, without unit: a mode of `f` hertz fades
   * to 37 % in `1 / (π f · lossFactor)` seconds.
   *
   * @exclusiveMinimum 0
   */
  readonly lossFactor: number;

  /**
   * How long two such bodies touch in a strike of about 1 m/s, in seconds: about
   * 0.0002 for steel, 0.001 for wood and 0.04 for flesh. The longest contact of
   * the participants counts, unless the event declares its own `strike`.
   *
   * @exclusiveMinimum 0
   */
  readonly contactSeconds: number;

  /**
   * Thickness over length of the bar that rings. A stouter body rings higher.
   *
   * @exclusiveMinimum 0
   * @default 0.05
   */
  readonly slenderness?: number;
}
