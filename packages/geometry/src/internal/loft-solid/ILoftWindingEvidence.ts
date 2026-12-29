import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolid } from "./ILoftSolid";

/**
 * Direct winding evidence captured for a part at one transformed query point.
 *
 * Reused only when the part reference, transformed coordinates, solid, root,
 * middle, leaves, and reach all match identically. Never recorded from
 * bound-only shortcuts.
 */
export interface ILoftWindingEvidence {
  readonly solid: ILoftSolid;
  readonly root: number | null;
  readonly middle: ILoftComposition.IPart["middle"];
  readonly leaves: Int32Array | undefined;
  readonly reach: number | undefined;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turns: number;
  readonly nearest: number;
  /** Certified open-ball radius around `(x, y, z)` free of solid triangles (0 when unknown). */
  readonly clear: number;
}
