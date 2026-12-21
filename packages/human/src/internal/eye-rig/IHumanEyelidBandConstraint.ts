import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";

/**
 * Semantic 3-band eyelid loop constraint specification and residual report
 * against the authoritative corneal-bulge globe surface (`prepareHumanGlobeRadius`).
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/prediction/fitter/losses/eyeball_collision.py:34-43,190-345`.
 * All vertex indices are derived from AutoMovie's procedural orbital topology
 * (never fixed template indices).
 */
export interface IHumanEyelidBandConstraint {
  /** Eye laterality (`left` = `+Z`, `right` = `-Z`). */
  readonly side: "left" | "right";
  /** Outer eyeball shell identifier; interior sclera/iris/pupil shells are rejected. */
  readonly shell: "sclera_exterior" | "cornea";
  /** Globe centre in world metres. */
  readonly centre: Readonly<AutoMovieVector3Tuple>;
  /** Authoritative corneal-bulge and limbal-sulcus globe radius law. */
  readonly radius: IHumanGlobeRadius;
  /** Semantic constraint bands on procedural orbital loop vertices. */
  readonly bands: readonly IHumanEyelidBandConstraint.IBand[];
}

export namespace IHumanEyelidBandConstraint {
  /** Three eyelid loop semantics: bilateral seat, one-sided floor, one-sided ceiling. */
  export type Kind = "shrinkwrap" | "keepabove" | "thickness";

  /** One procedural loop band with its target clearance offset in metres. */
  export interface IBand {
    readonly kind: Kind;
    /** Vertex indices in the skin positions array (procedural topology). */
    readonly vertices: ArrayLike<number>;
    /** Signed clearance offset from `R(theta)` in metres (default by band kind). */
    readonly offset?: number;
  }

  /** Measured per-band residual summary in metres. */
  export interface IBandReport {
    readonly kind: Kind;
    readonly count: number;
    readonly offset: number;
    /** Root-mean-square signed/one-sided residual in metres. */
    readonly rms: number;
    /** Worst violation magnitude in metres (`>= 0`). */
    readonly maxMagnitude: number;
    /** Skin vertex index carrying `maxMagnitude`, or `-1` when empty. */
    readonly worstVertex: number;
  }

  /** Aggregate evaluation result across all semantic bands for one eye. */
  export interface IResult {
    readonly side: "left" | "right";
    readonly shell: "sclera_exterior" | "cornea";
    readonly bands: readonly IBandReport[];
    /** Worst one-sided globe penetration across `keepabove` bands, metres. */
    readonly maxPenetration: number;
    /** Worst one-sided lift-off across `thickness` bands, metres. */
    readonly maxLiftOff: number;
    /** Worst bilateral contact deviation across `shrinkwrap` bands, metres. */
    readonly maxContactDrift: number;
  }
}
