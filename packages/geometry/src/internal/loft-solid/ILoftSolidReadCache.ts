import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";

/**
 * Call-local cache of `(solid, frame)` readings evaluated at a single query point `(x, y, z)`.
 *
 * Cleared before every new query point (one count, or one per repeated solid). Never persists across distinct points
 * or calls. Eliminates duplicate BVH and winding evaluations when the same placed solid
 * appears multiple times in a composition (e.g. `ear` in both `union(head, ear)` and
 * `difference(0, earHollow, ear)`), and allows `findActiveBlendDetail` to evaluate
 * `baseNode` and `cutterNode` explicitly while reusing the exact solid readings already
 * computed at the cell center.
 */
export interface ILoftSolidReadCache {
  /** Disjoint ranges for a fixed tree. A missing solid has only one occurrence. */
  readonly groups?: ReadonlyMap<ILoftSolid, { readonly start: number; count: number }>;
  count: number;
  readonly solids: ILoftSolid[];
  readonly frames: (ILoftFrame | null)[];
  readonly limits: number[];
  readonly readings: (ILoftSolidReading | null)[];
  readonly turns: number[];
  readonly nearests: number[];
  readonly clears: number[];
  readonly windSlot?: Float64Array;
}
