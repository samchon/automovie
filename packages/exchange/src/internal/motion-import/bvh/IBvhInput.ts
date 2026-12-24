/** One forward-only token cursor, including the original numeric spelling. */
export interface IBvhInput {
  next(): string;
  expect(value: string): void;
  number(): number;

  /** Characters not read yet, which bound every declared count. */
  remaining(): number;
  done(): boolean;
}
