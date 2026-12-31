import type { IRowedBoatPartInput } from "./IRowedBoatPartInput";

export interface ISweptBoatPartInput extends IRowedBoatPartInput {
  readonly thwarts?: number;
}
