import type { IContactPoint } from "./IContactPoint";

/** Source positions and the key indices covered by each declaration. */
export interface IContactSources {
  points: (IContactPoint | undefined)[][];
  /** Half-open index ranges in declaration order. Feet use ground detection. */
  ranges: (readonly [first: number, after: number] | null)[];
}
