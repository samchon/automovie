
import type { IKey } from "./IKey";

export interface ICourse {
  keys: readonly IKey[];
  lengths: readonly number[];
  released: boolean;
}
