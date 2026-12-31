/** Both paths include their endpoints. Each extra row lies between common knots. */
export interface IHumanRim {
  readonly upper: number[];
  readonly lower: number[];
  readonly splits: [row: number, start: number, end: number, fraction: number][];
}
