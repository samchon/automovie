import type { ISequenceDigit } from "./ISequenceDigit";

/** An admitted sequence key at its action second. */
export interface IKey {
  time: number;
  stop: boolean;
  digits: readonly ISequenceDigit[];
  event?: string;
}
