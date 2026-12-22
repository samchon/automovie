import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieGarmentRim } from "./IAutoMovieGarmentRim";
import type { IAutoMovieGarmentStitch } from "./IAutoMovieGarmentStitch";

/** Sewn mid-surface before placement or folding, excluding seam allowances. */
export interface IAutoMovieGarmentTopology {
  /** Panel-local material coordinates in metres per draw vertex. */
  readonly flat: readonly IAutoMovieVector2[];
  readonly panels: readonly string[];
  /** Physical particle per draw vertex. */
  readonly particles: readonly number[];
  /** Counterclockwise triples of draw indices. */
  readonly indices: readonly number[];
  /** Lumped kilograms per physical particle, without the cloth that darts take up. */
  readonly masses: readonly number[];
  readonly seams: readonly IAutoMovieGarmentStitch[];
  readonly rims: readonly IAutoMovieGarmentRim[];

  /** Where the cloth rests folded. Absent: every piece rests flat. */
  readonly folds?: readonly IAutoMovieGarmentTopology.IFold[];

  /** Where a piece is sewn onto the face of another. Absent: nowhere. */
  readonly overlays?: readonly IAutoMovieGarmentTopology.IOverlay[];
}
export namespace IAutoMovieGarmentTopology {
  /**
   * An overlay as pairs of draw vertices, in sewing order. The two vertices of
   * a pair stay two particles, held together by the stitches and apart by the
   * thickness of the cloth.
   */
  export interface IOverlay {
    /** The cut's overlay. */
    readonly id: string;

    /** The face of the piece below that the other lies on. */
    readonly side: "outer" | "inner";

    /** Draw vertices of the piece on top. */
    readonly above: readonly number[];

    /** Draw vertices of the piece below, one for each of `above`. */
    readonly below: readonly number[];
  }


  /** A fold as the edges of the cloth that lie along it. */
  export interface IFold {
    /** The cut's fold. */
    readonly id: string;

    /** Rest angle out of the panel's plane. Positive turns the outer faces together. */
    readonly degrees: number;

    /** Pairs of draw vertices. A sewn-out dart leaves a gap between them. */
    readonly edges: readonly (readonly [number, number])[];
  }
}
