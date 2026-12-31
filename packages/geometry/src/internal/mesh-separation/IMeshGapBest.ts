import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import type { IMeshGapWitness } from "./IMeshGapWitness";
import type { exactMeshGap } from "./exactMeshGap";

/** The running least squared distance of one walk. */
export interface IMeshGapBest {
  distance2: number;

  /** Exact feature comparison data, with the two offsets included. */
  exact?: ReturnType<typeof exactMeshGap>;

  /** Linear distance, including when its square would underflow or overflow. */
  distance?: number;

  /** Subtract the two local offsets before choosing the nearest pair. */
  readonly margins?: {
    readonly first?: ArrayLike<number>;
    readonly second?: ArrayLike<number>;
    readonly maximum: number;
    gap: number;
    upper?: number;
  };

  /** The first surface's triangle of the pair at that distance. */
  first?: IMeshGapTriangle;

  /** The second surface's triangle of that pair. */
  second?: IMeshGapTriangle;

  /** When provided, captures the winning feature and shares in one pass. */
  readonly witness?: IMeshGapWitness;
}
