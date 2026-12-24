/** One forward-only token cursor, including the original numeric spelling. */
export interface IBvhInput {
  next(): string;
  expect(value: string): void;
  number(): number;

  /** Characters not read yet, which bound every declared count. */
  remaining(): number;

  /** Whether only white space is left. It reads nothing. */
  done(): boolean;
}
