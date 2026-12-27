import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieGarmentFinish } from "./IAutoMovieGarmentFinish";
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

  /** Particles at which an unsewn edge turns a corner that its piece was drawn with. Absent: none. */
  readonly corners?: readonly number[];

  /** Turned edges, named as the rims name them. Absent: every edge is cut. */
  readonly finishes?: readonly IAutoMovieGarmentFinish[];

  /**
   * Cloths that lie on each other at each draw vertex, joined all over: those of its piece,
   * of the turned edge there, or of the allowance beside a seam. A face has the mean of its corners. Absent: one everywhere.
   */
  readonly plies?: readonly number[];

  /** Where the cloth rests folded. Absent: every piece rests flat. */
  readonly folds?: readonly IAutoMovieGarmentTopology.IFold[];

  /** Where a piece is sewn onto the face of another. Absent: nowhere. */
  readonly overlays?: readonly IAutoMovieGarmentTopology.IOverlay[];

  /** Where buttons and zipper teeth sit, in declared order. Absent: none. */
  readonly closures?: readonly IAutoMovieGarmentTopology.IClosure[];

  /** Where the named sites lie on the sewn cloth, in declared order. Absent: none. */
  readonly sites?: readonly IAutoMovieGarmentTopology.ISite[];
}
export namespace IAutoMovieGarmentTopology {
  /**
   * A named site as a place of the cloth itself. It keeps to the same thread
   * however the cloth moves, so its frame is read from a few particles.
   */
  export type ISite = IFaceSite | IMouthSite;

  /** A place on one face of the sewn cloth, carried by its three particles. */
  export interface IFacePlace {
    /** Particles of the face that holds the site, counterclockwise seen from its outer side. */
    readonly particles: readonly [number, number, number];

    /** Share of each particle in the site's place. Their sum is one. */
    readonly weights: readonly [number, number, number];

    /**
     * A flat direction of the face, as multiples of its edges from the first
     * particle to the second and to the third. It is the direction of the drawn
     * line, or on a surface the chart's `+Y`.
     */
    readonly along: readonly [number, number];
  }

  /** One stop of a face site, reached when its closure is shut. */
  export interface IFaceStop extends IFacePlace {
    readonly closure: string;
  }

  /** The middle of a drawn line, or the centre of a surface. */
  export interface IFaceSite extends IFacePlace {
    readonly type: "face";

    /** The cut's site. */
    readonly id: string;

    /** The side of the cloth that the frame points out of. */
    readonly side: "outer" | "inner";

    /**
     * The frame's axis out of that side: `y` on a surface, and `z` on an edge
     * or a mouth.
     */
    readonly normal: "y" | "z";

    /**
     * Further places in order of closing. While any of their closures is shut, the site
     * lies at the last shut one. Absent: it stays at its base place.
     */
    readonly stops?: readonly IFaceStop[];
  }

  /** The whole of an opening. */
  export interface IMouthSite {
    readonly type: "mouth";

    /** The cut's site. */
    readonly id: string;

    /**
     * Particles along the opening, with the cloth to the left seen from its
     * outer side. A straight line from the last to the first closes it.
     */
    readonly particles: readonly number[];

    /**
     * For each of `particles`, the third corner of the face along the piece from it to the
     * next one, or `null` where no face lies along that piece. It tells on which side of a
     * shut opening the cloth lies. Absent: unknown, and a shut opening has no frame.
     */
    readonly beside?: readonly (number | null)[];
  }

  /** The two places that meet when a closure is shut, as draw vertices. */
  export interface IClosure {
    /** The cut's closure. */
    readonly id: string;
    readonly left: number;
    readonly right: number;
  }

  /**
   * An overlay as pairs of draw vertices, in sewing order. The two vertices of
   * a pair stay two particles, held together by the stitches and apart by the
   * thickness of the cloth. A place where a seam already joins the two has no pair.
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
