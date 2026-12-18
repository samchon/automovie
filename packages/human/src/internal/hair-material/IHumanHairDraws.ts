/** Random numbers taken one after another from one stream. */
export interface IHumanHairDraws {
  /** Uniform from `low` up to `high`. */
  uniform(low: number, high: number): number;

  /** Normal of a mean and a standard deviation. */
  normal(mean: number, deviation: number): number;

  /** Beta of two shapes above one, from 0 to 1. */
  beta(a: number, b: number): number;
}
