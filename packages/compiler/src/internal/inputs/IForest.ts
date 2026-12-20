import type { ICollection } from "./ICollection";
import type { IRoot } from "./IRoot";

export interface IForest {
  readonly roots: ReadonlyMap<string, IRoot>;
  readonly collections: ReadonlyMap<string, ICollection>;
  readonly revision: number;
  readonly modified: readonly number[];
  readonly bytes: number;
}
