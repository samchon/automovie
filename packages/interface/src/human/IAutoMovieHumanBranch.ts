import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigMass } from "../rig/IAutoMovieRigMass";
import type { IAutoMovieRigRange } from "../rig/IAutoMovieRigRange";

/**
 * A separately bound extension of a figure.
 *
 * Each segment has a closed shell. The skin under its root stays closed.
 * Connect segments by naming a parent and placing the child frame on it.
 * An invalid segment and the segments it carries are omitted with findings.
 */
export interface IAutoMovieHumanBranch {
  /**
   * Unique name among segments and the original links. The resulting link,
   * joint and part have the same id, `branch/<id>`.
   *
   * @pattern ^[^/]+$
   */
  readonly id: string;
  /** Original link or parent segment name, independent of declaration order. */
  readonly anchor: string;
  /**
   * Name of a second segment reflected across the parent's local YZ plane.
   * It hangs from the parent's reflected partner when the parent declares one.
   * Without this name there is only one segment.
   */
  readonly pair?: string;
  /**
   * Rest frame in the parent, metres. The original links use left, up,
   * forward axes. The segment grows along its own +Z.
   */
  readonly frame: IAutoMovieRigidTransform;
  /** Ordered rotations. Empty or absent fixes the segment to its parent. */
  readonly turns?: readonly IAutoMovieHumanBranch.ITurn[];
  /**
   * Corresponding outlines in increasing axial order. The first lies at zero,
   * the last gives the length. Vary the centres for curvature and the outline
   * sizes for taper.
   *
   * @minItems 2
   */
  readonly sections: readonly IAutoMovieHumanBranch.ISection[];
  /** Optional open sheet carried by the same link as its attached edge. */
  readonly membrane?: IAutoMovieHumanBranch.IMembrane;
  /** Optional point of contact in this link, metres, +Y outward, named `branch/<id>/site`. */
  readonly site?: IAutoMovieRigidTransform;
  /** Mass and inertia of this segment alone in link axes. Absent means unknown. */
  readonly mass?: IAutoMovieRigMass;
  /** If true, draw without mass, contact shapes or a site. Absent means physical. */
  readonly decorative?: boolean;
}

export namespace IAutoMovieHumanBranch {
  /** One independent angle with its zero in the declared frame. */
  export interface ITurn {
    /** Unique axis name in this joint. */
    readonly id: string;
    /** Right-hand axis in the link after the preceding turns. */
    readonly direction: IAutoMovieVector3;
    /** Degrees, including zero. */
    readonly range: IAutoMovieRigRange;
  }

  /** One transverse sketch. */
  export interface ISection {
    /** Local Z in metres. */
    readonly at: number;
    /**
     * Convex XY polygon in metres, counterclockwise from +Z. Keep the same
     * number of corners and correspondence from one section to the next.
     *
     * @minItems 3
     */
    readonly outline: readonly IAutoMovieVector2[];
  }

  /** A strip from a longitudinal edge of the shell to a second rail. */
  export interface IMembrane {
    /** Zero-based corner of every section that carries the first rail. */
    readonly corner: number;
    /** One XY point in metres at each section. The front runs from the shell to this rail, then along +Z. */
    readonly edge: readonly IAutoMovieVector2[];
  }
}
