import type { IContactPoint } from "./IContactPoint";

/** Source positions and the key indices covered by each declaration. */
export interface IContactSources {
  points: (IContactPoint | undefined)[][];
  /** Source key ranges in declaration order. Null requests ground detection. */
  ranges: (readonly [first: number, after: number] | null)[];
}
