import type { IFittedContact } from "../implicit-surface/IFittedContact";
import type { IPreparedSkinStrain } from "../skinning/IPreparedSkinStrain";
import type { prepareFoldOffsets } from "../skinning/prepareFoldOffsets";
import type { prepareSkinNormals } from "../skinning/prepareSkinNormals";
import type { ISkinSolver } from "./ISkinSolver";

/**
 * What one skin is solved by. Each member makes its answer at the first call and keeps it.
 *
 * An edited shape takes over every member whose inputs are the same objects as before. A pose is
 * solved in one call, so skins that share a member do not disturb each other.
 */
export interface IPreparedSkin {
  /** Reads the mesh with its targets, the links at rest and the contact. */
  readonly solver: () => ISkinSolver;

  /** The contact on this shape, or `null` without one. Reads the points, the normals, the faces and the links at rest. */
  readonly contact: () => Pick<IFittedContact, "contact" | "index"> | null;

  /** Reads the points, the faces and the weights, but neither targets nor links. */
  readonly strain: () => IPreparedSkinStrain;

  /** Reads what the strain reads, and the links at rest. */
  readonly folds: () => ReturnType<typeof prepareFoldOffsets>;

  /** Reads what the folds read, the normals and the reach. */
  readonly normals: () => ReturnType<typeof prepareSkinNormals>;
}
