/** The change at one instant, and the keys around it from which its rate is read. */
export interface IBodyStep {
  /** First variable of the instant, of the key before it and of the key after it. */
  readonly at: number;
  readonly before: number;
  readonly after: number;
  /** Seconds between those two keys, zero where the change stands alone. */
  readonly seconds: number;
}
