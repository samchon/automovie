/**
 * The prepared effects, by the row that names them.
 */
export interface IHumanAttributeEffectReaders {
  lock: (value: number | undefined, neutral: number) => number;
  correction: (value: number | undefined, neutral: number) => number;
  dress: (value: number | undefined, neutral: number) => number;
  pace: (value: number | undefined, neutral: number) => number;
  latency: (value: number | undefined, neutral: number) => number;
  speed: (value: number | undefined, neutral: number) => number;
  herding: (value: number | undefined, neutral: number) => number;
  fluctuation: (value: number | undefined, neutral: number) => number;
}
