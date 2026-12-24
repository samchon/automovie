import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigSurfaceLine } from "../../rig/IAutoMovieRigSurfaceLine";
import type { IAutoMovieRigSurfacePatch } from "../../rig/IAutoMovieRigSurfacePatch";
import type { IAutoMovieRigSurfacePoint } from "../../rig/IAutoMovieRigSurfacePoint";
import type { IAutoMovieAffordance } from "../IAutoMovieAffordance";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A place something touches: a seat, a grip, a ledge, a top others stand on.
 *
 * The site follows the joint that carries the part its anchor names, unless
 * `rides` states another. A size may name a part instead of repeating a number
 * that the part's shape already has.
 *
 * @template Id The model's joint and site ids.
 * @todo Waits for the engine to use any declared site and joint with any
 *   effector whose shape and load fit. Then a site with its contact shape, or a
 *   joint, replaces this type.
 */
export interface IAutoMovieModelSite<
  Id extends string = string,
> extends Omit<
  IAutoMovieAffordance<Id>,
  | "kind"
  | "frame"
  | "extent"
  | "outline"
  | "length"
  | "width"
  | "depth"
  | "height"
  | "aperture"
  | "radius"
  | "parts"
  | "rides"
  | "travel"
  | "reverse"
  | "follows"
  | "rollingRadius"
  | "strength"
  | "surface"
> {
  /**
   * What the place is for, for a reader that still asks. Absent, the place offers
   * what its `surface` and its `holds` say, to whatever fits them.
   */
  kind?:
    | "stack-top"
    | "handle"
    | "socket"
    | "hook"
    | "seat"
    | "surface"
    | "bar"
    | "ledge"
    | "stirrup"
    | "rein"
    | "aperture"
    | "circular-aperture"
    | "cavity";

  /**
   * The surface at which it touches, as the affordance takes it, or one whose
   * sizes parts give.
   */
  surface?:
    | IAutoMovieRigSurfacePoint
    | IAutoMovieRigSurfaceLine
    | IAutoMovieRigSurfacePatch
    | IAutoMovieModelSite.ISpan
    | IAutoMovieModelSite.IRectangle;

  /** The site's frame at rest, or its near end beside `to`. */
  at: IAutoMovieModelAnchor;

  /**
   * The far end of a site that spans two places, such as a string from bridge to
   * nut. The site then lies midway with `+X` from `at` to here and the `+Y` of
   * `at` made square to it, and an absent `length` is the distance between them.
   */
  to?: IAutoMovieModelAnchor;

  /**
   * Points of a support in the site's XZ plane, metres, in any order. Their convex
   * hull is its surface.
   *
   * @minItems 3
   */
  extent?: readonly IAutoMovieVector3[];

  /**
   * Drawable outline in the site's XZ plane, metres, as the affordance takes it. `"face"` reads the one convex face of the anchor's part
   * that the site lies on, and gives `width` and `depth` where they are absent.
   */
  outline?: readonly IAutoMovieVector3[] | "face";

  /**
   * Takes the largest rectangle about the site, along its `X` and `Z`, that its
   * part's face holds clear of some parts. It gives the `width`, the `depth` and
   * the `outline` where they are absent.
   */
  cover?: IAutoMovieModelSite.ICover;

  /**
   * Size along the site's `+X`, metres, as the affordance takes it. Absent on a
   * `handle` or `bar` whose anchor's part is a `torus`, it is the length of one
   * of the torus's straight segments, and on a `limb` the length of the limb.
   */
  length?: IAutoMovieModelSite.Size;

  /** Size along the site's `+X`, metres, as the affordance takes it. */
  width?: IAutoMovieModelSite.Size;

  /** Size along the site's `+Z`, metres, as the affordance takes it. */
  depth?: IAutoMovieModelSite.Size;

  /** Positive clear height of an aperture or cavity along the site's `+Y`, metres. */
  height?: IAutoMovieModelSite.Size;

  /**
   * Width across the grip, metres, as the affordance takes it; a part gives its
   * size along the site's `+Z`. Absent on a `handle` or `bar` on a `limb`, it is
   * the diameter of the circle with the perimeter of the limb's section; a
   * `precision` or `lateral` grip there must state it.
   */
  aperture?: IAutoMovieModelSite.Size;

  /**
   * Radius, metres, as the affordance takes it; a part gives half its size along
   * the site's `+Z`. `passes` measures it instead.
   */
  radius?: IAutoMovieModelSite.Size;

  /**
   * What passes through the site clear of every solid part: the largest circle
   * about it in its XZ plane, which gives the `radius` and the surface. Beside a
   * stated `radius` it is left out.
   */
  passes?: "circle";

  /**
   * What the bar under the site is made of and where it is fixed, in place of a
   * measured `load`: the load is the force across the bar, at the site, that
   * breaks it at its root. The bar is the `materialPart`, else the anchor's part,
   * and is counted as weightless.
   */
  bears?: IAutoMovieModelSite.IBears;

  /** The joint that carries the site, or `null` for none; derived when absent. */
  rides?: Id | null;
}
export namespace IAutoMovieModelSite {
  /** A size in metres, or what gives it. */
  export type Size = number | IPartSize | IThrough | IBetween;

  /**
   * A straight edge or round bar along the `+X` of the surface, centred on its
   * origin. It becomes a line of two points. A part gives its size along the axes
   * of the surface.
   */
  export interface ISpan {
    /** The variant. */
    type: "span";

    /** Length along `+X`, metres. */
    length: Size;

    /**
     * Radius of the round body around it, metres; a part gives half its size along
     * `+Z`. Absent, the edge is sharp.
     */
    radius?: Size;
  }

  /**
   * A flat rectangle in the XZ plane of the surface, centred on its origin. It
   * becomes a patch of four corners. A part gives its size along the axes of the
   * surface.
   */
  export interface IRectangle {
    /** The variant. */
    type: "rectangle";

    /** Size along `+X`, metres. */
    width: Size;

    /** Size along `+Z`, metres. */
    depth: Size;
  }

  /** The own size of a part. */
  export interface IPartSize {
    /** The part. */
    part: string;
  }

  /**
   * How much of a part the site's `+Y` passes through from its origin on, as a
   * vent runs through the wall of a gun.
   */
  export interface IThrough {
    /** The part. */
    through: string;
  }

  /** The straight distance between two places. */
  export interface IBetween {
    /** The two places; only their origins count. */
    between: readonly [IAutoMovieModelAnchor, IAutoMovieModelAnchor];
  }

  /** What a rectangle on a face keeps off. */
  export interface ICover {
    /**
     * The parts that stand on the face, such as walls; none when empty. A
     * repeated part's declared id names all its copies.
     */
    clear: readonly string[];
  }

  /** The strength of a bar held at one end. */
  export interface IBears {
    /**
     * Bending strength, the modulus of rupture, pascals.
     *
     * @exclusiveMinimum 0
     */
    rupture: number;

    /** Where the bar is fixed. */
    root: IAutoMovieModelAnchor;
  }
}
