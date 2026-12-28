import type { IAutoMoviePart } from "@automovie/interface";

import type { ArchetypeMigrationOwner } from "./ArchetypeMigrationOwner";
import type { IPartChoice } from "./IPartChoice";

/**
 * Contract types for the low-vs-high detail surface and physical invariance
 * inventory check over committed part families.
 */
export namespace IPartDetailCheck {
  /** One choice of a part family to assemble once and inspect at `"low"` and `"high"`. */
  export interface ISubject {
    /** Stable inventory key `<module>#<export>.<method>`. */
    readonly key: string;

    /** The choice of the family that it builds, as `<input>=<value>`. `default` when absent. */
    readonly choice?: string;

    /** The input that it varies, and the choice of the same family without it. */
    readonly varies?: IPartChoice["varies"];

    /** Campaign issue owning this family. */
    readonly owner: ArchetypeMigrationOwner;

    /** Migration destination target key. */
    readonly target: string;

    /** Inventory justification when `"high"` intentionally equals `"low"`. */
    readonly sameDetailReason?: string;

    /** Pieces whose high drawing is a sheet that the family leaves open on purpose. */
    readonly open?: (id: string) => boolean;

    /** Assembles the part declaration once for both detail modes. */
    readonly build: () => IAutoMoviePart;
  }

  /** Cheap deterministic geometry summary of one compiled appearance. */
  export interface ISurfaceDigest {
    /** Number of model parts in `appearance.parts`. */
    readonly partCount: number;

    /** Number of primitive parts. */
    readonly primitiveCount: number;

    /** Number of explicit triangle-mesh parts. */
    readonly meshCount: number;

    /** Total mesh vertices across all mesh parts. */
    readonly vertexCount: number;

    /** Total triangles across all mesh parts. */
    readonly triangleCount: number;

    /** Deterministic digest over part geometry and transforms (excluding material-only changes). */
    readonly digest: string;
  }

  /** One violation detected when comparing `"low"` and `"high"` for a family. */
  export interface IFinding {
    /** Violation kind. */
    readonly kind:
      | "build-error"
      | "compile-error"
      | "mass-mismatch"
      | "joints-mismatch"
      | "sites-mismatch"
      | "solids-mismatch"
      | "findings-mismatch"
      | "extent-mismatch"
      | "pieces-mismatch"
      | "open-surface"
      | "idle-choice"
      | "equal-detail"
      | "stale-same-detail-reason";

    /** Inventory key of the family. */
    readonly key: string;

    /** The choice of the family that shows it. */
    readonly choice: string;

    /** Campaign issue owning this family. */
    readonly owner: ArchetypeMigrationOwner;

    /** Destination target key. */
    readonly target: string;

    /** Human-readable measured discrepancy. */
    readonly detail: string;
  }

  /** Aggregate report across all checked part families. */
  export interface IReport {
    /** Total families checked. */
    readonly checked: number;

    /** Families whose `"high"` surface differs from `"low"`. */
    readonly differing: number;

    /** Families whose `"high"` surface equals `"low"` and are justified. */
    readonly justifiedEqual: number;

    /** Families whose `"high"` surface equals `"low"` without justification. */
    readonly unjustifiedEqual: number;

    /** All violations in deterministic order by key and kind. */
    readonly findings: readonly IFinding[];
  }
}
