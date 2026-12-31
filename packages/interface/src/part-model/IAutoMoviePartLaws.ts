import type { AutoMovieAcousticMaterial } from "../material";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelFriction,
} from "../model";
import type { IAutoMovieMotionBranch } from "../motion";
import type { IAutoMoviePartGround } from "./IAutoMoviePartGround";
import type { IAutoMoviePartMount } from "./IAutoMoviePartMount";

/**
 * Laws evaluated in the active occurrence's draw and local frame.
 *
 * Each stated use field replaces that whole field on its definition. Empty
 * collections clear the inherited entries. Enclosing scopes retain their
 * own laws. Resolve part, site and joint paths relative to this occurrence
 * as for coats, with `.` naming the occurrence itself. Report independent
 * faults in input order and keep each law whose prerequisites hold.
 */
export interface IAutoMoviePartLaws {
  /** Floor and horizontal origin after rest placement. */
  readonly ground?: IAutoMoviePartGround;
  /** Placement on another body after grounding. */
  readonly attach?: IAutoMoviePartMount;
  /** Explicit lower mass bound in kilograms. Omission leaves masses unchanged. */
  readonly correction?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDeclaration.IMassBound, string>;
  /**
   * Quantities solved before binding dependent shapes. Each solved id is
   * a local dimension in its declared draw unit or the unit of its move.
   */
  readonly unknowns?: IAutoMovieModelDeclaration["unknowns"];
  /**
   * Bind-time constraints. Use `part: null` and `moves[].by` to move a
   * local anchor by an unknown. Report dependencies on unavailable geometry
   * at that anchor. Grounding may read placed parts and sites afterwards.
   */
  readonly equations?: IAutoMovieModelDeclaration["equations"];
  /** Posed checks in declaration order, requested by the relations product. */
  readonly relations?: IAutoMovieModelDeclaration["relations"];
  /** Permitted overlaps, requested by the fits product. */
  readonly fits?: IAutoMovieModelDeclaration["fits"];
  /** Measured surface pairs by relative solid path. */
  readonly frictions?: Readonly<Record<
    string,
    readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelFriction, string>[]
  >>;
  /** Wind-loaded beams by relative part path, including the exposed area in square metres. */
  readonly stems?: Readonly<Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMovieMotionBranch, string>
  >>;
  /** Sound class when struck. Omission leaves the class unspecified. */
  readonly acoustic?: AutoMovieAcousticMaterial;
}
