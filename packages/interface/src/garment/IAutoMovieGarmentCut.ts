import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGeometry } from "../model/IAutoMovieGeometry";
import type { IAutoMovieGarmentClosure } from "./IAutoMovieGarmentClosure";
import type { IAutoMovieGarmentDeclaration } from "./IAutoMovieGarmentDeclaration";
import type { IAutoMovieGarmentPattern } from "./IAutoMovieGarmentPattern";
import type { IAutoMovieGarmentSeam } from "./IAutoMovieGarmentSeam";
import type { IAutoMovieGarmentSite } from "./IAutoMovieGarmentSite";
import type { IAutoMovieGarmentSolid } from "./IAutoMovieGarmentSolid";
import type { IAutoMovieGarmentSpan } from "./IAutoMovieGarmentSpan";
import type { IAutoMovieGarmentTopology } from "./IAutoMovieGarmentTopology";

/** A garment cut from its declaration, independent of any wearer, in metres. */
export interface IAutoMovieGarmentCut {
  readonly name: string;

  /** The solved and sampled stitch loops. */
  readonly pattern: IAutoMovieGarmentPattern;

  /** One outline per panel, in the same order. */
  readonly outlines: readonly IAutoMovieGarmentCut.IOutline[];

  /** Value of each figure and each unknown. */
  readonly solution: Readonly<Record<string, number>>;

  /** The declared seams that this cut sews. The sewn surface also lists a stitch for each dart. */
  readonly seams: readonly IAutoMovieGarmentSeam[];

  readonly closures: readonly IAutoMovieGarmentClosure[];

  /** The declared overlays this cut sews, in declared order. */
  readonly overlays: readonly IAutoMovieGarmentCut.IOverlay[];

  /** The declared folds this cut has, in declared order. */
  readonly folds: readonly IAutoMovieGarmentCut.IFold[];

  /** Areal density in kg/m², or `null` for pieces that are never sewn. */
  readonly density: number | null;

  /** What the garment states of its cloth beside its density. Absent: nothing was measured. */
  readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];

  /** The sewn mid-surface, or `null` without a density or where the pieces cannot be sewn, which a finding tells. */
  readonly topology: IAutoMovieGarmentTopology | null;

  /** The declared supports that this cut has, in declared order. */
  readonly holds: readonly IAutoMovieGarmentCut.IHold[];

  /** The declared sites this cut has, in declared order. */
  readonly sites: readonly IAutoMovieGarmentCut.ISite[];

  /** The declared solids that lie on these sites, in declared order. Absent: none. */
  readonly solids?: readonly IAutoMovieGarmentCut.ISolid[];

  /** Start of each panel by its id, for those that declare one. */
  readonly placements: Readonly<
    Record<string, IAutoMovieGarmentCut.IPlacement>
  >;
}
export namespace IAutoMovieGarmentCut {
  /** An opening held at its level on the support. */
  export interface IHold extends Omit<
    IAutoMovieGarmentDeclaration.IHold,
    "level"
  > {
    /** Metres above the support's point, or along the line of `around` from its beginning. Absent: zero. */
    readonly level?: number;
  }

  /** A declared start with its pivot in the panel's final chart. */
  export interface IPlacement {
    readonly pivot: IAutoMovieVector2;

    /** The pivot's place relative to the centre of the held opening. */
    readonly translation: IAutoMovieVector3;

    /** Degrees about the garment's `Y` axis, then about its `X` axis (absent: none), then about its `Z` axis. */
    readonly turn: { readonly x?: number; readonly y: number; readonly z: number };

    /** The ring of the wearer that the piece goes round, by its name. Absent: it stands flat. */
    readonly around?: string;

    /** Whether it stands in the frame of that ring's part. Absent: in the garment's frame. */
    readonly within?: true;

    /** Cloths between the wrapped piece and the body. Absent: none. */
    readonly layer?: number;
  }

  /** Runs sewn onto the face of another panel. */
  export interface IOverlay {
    readonly id: string;

    /** The runs on top that this cut sews, in sewing order. */
    readonly runs: readonly IAutoMovieGarmentSpan[];

    /** The panel below. */
    readonly panel: string;

    /** The line in the final chart of the panel below, in sewing order. */
    readonly points: readonly IAutoMovieVector2[];

    /** The face of the panel below that the overlay lies on. */
    readonly side: "outer" | "inner";
  }

  /** A line at which a panel rests folded. */
  export interface IFold {
    readonly id: string;
    readonly panel: string;

    /** The line in the panel's final chart. */
    readonly points: readonly IAutoMovieVector2[];

    /** The panel's edges that the line follows. Absent: it is drawn across the panel. */
    readonly runs?: readonly string[];

    /** Rest angle out of the panel's plane. Positive turns the outer faces together. */
    readonly degrees: number;
  }

  /** A site drawn on the flat cloth, before the garment is worn. */
  export interface ISite {
    readonly id: string;

    /** What the site is, as declared. */
    readonly type: IAutoMovieGarmentSite["type"];

    /** The side of the cloth that faces the hand. */
    readonly side: "outer" | "inner";

    /** How far something can go into a `socket`, or `null` on another site. */
    readonly depth: number | null;

    readonly place: ILine | IMark | IAutoMovieGarmentSite.IOpening;

    /**
     * Further places in order of closing, each reached when its closure is shut. Absent:
     * the site stays at `place`.
     */
    readonly stops?: readonly ISiteStop[];
  }

  /** One further place of a site on flat cloth, reached when its closure is shut. */
  export interface ISiteStop {
    readonly closure: string;
    readonly place: ILine | IMark;
  }

  /** A solid part in the frame of the site that it follows, metres. */
  export interface ISolid {
    readonly id: string;

    /** Id of the site. */
    readonly site: string;

    /** Kilograms of all its forms together. */
    readonly mass: number;

    /** Absent: none is stated. */
    readonly material?: IAutoMovieGarmentSolid.Material;

    /** @minItems 1 */
    readonly forms: readonly ISolidForm[];

    /** Both ends of the round line inside it by which a hand takes it. */
    readonly line: readonly [IAutoMovieVector3, IAutoMovieVector3];

    /** Radius around that line. */
    readonly radius: number;
  }

  /** One form of a solid, in the frame of its site. */
  export interface ISolidForm {
    readonly geometry: IAutoMovieGeometry;
    readonly transform: IAutoMovieTransform;
  }

  /**
   * The line of an edge or a mouth, or the outline of a surface, whose last
   * point joins the first. Its cloth lies to its left seen from the panel's
   * outer side. A point drawn on a curved run may lie off the sampled loop by
   * the run's own sag.
   */
  export interface ILine {
    readonly type: "line";
    readonly panel: string;

    /** Points in the panel's final chart. */
    readonly points: readonly IAutoMovieVector2[];
  }

  /** One point of a panel. Its cloth lies to the left of `along`, seen from the panel's outer side. */
  export interface IMark {
    readonly type: "mark";
    readonly panel: string;

    /** In the panel's final chart. */
    readonly point: IAutoMovieVector2;

    /** Unit direction in the panel's final chart. */
    readonly along: IAutoMovieVector2;
  }

  /** The lines a panel is cut along. */
  export interface IOutline {
    readonly panel: string;

    /** Counterclockwise outer cut line. */
    readonly points: readonly IAutoMovieVector2[];

    /**
     * Clockwise cut lines around the places inside `points` that neither the panel nor an
     * allowance covers, such as the inside of a slot whose mouth its allowances close.
     * Absent: none.
     */
    readonly pockets?: readonly (readonly IAutoMovieVector2[])[];

    /**
     * Stitch lines of the openings inside the panel, then of the darts that reach no edge,
     * each a closed loop. Their allowance lies inside the loop. Absent: none.
     */
    readonly holes?: readonly (readonly IAutoMovieVector2[])[];

    /** Area inside the stitch line in m², with the cloth of `holes` counted in. */
    readonly grossArea: number;

    /** Area inside the cut line in m², without `pockets` and with the cloth of `holes` counted in. */
    readonly cutArea: number;
  }
}
