/**
 * Result of bilateral capsule-contest linear-blend skinning: deformed vertex
 * positions in metres and per-joint deformation receipts.
 */
export interface IHumanCapsuleBindResult {
  /** Deformed vertex positions `[x0, y0, z0, ...]`, metres. */
  readonly positions: Float64Array;
  /** Per-joint summary of moved vertices, fully-bound vertices (`w >= 0.999`), and turn angle. */
  readonly moved: {
    name: string;
    moved: number;
    full: number;
    degrees: number;
  }[];
}
