/** What an earlier fit of the same movement has written, of which a part may still hold. */
export interface IFittedBefore<Curves> {
  /** The seconds between which it wrote each time alone, rising. */
  readonly seconds: readonly number[];

  /** What it wrote. No part of it was told as a movement that no curve can follow. */
  readonly curves: Curves;

  /** Whether the movement is the same number for number from the right side of one second to the left side of another. */
  readonly isSame: (start: number, end: number) => boolean;
}
