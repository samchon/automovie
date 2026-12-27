import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelPlaceContact } from "../IAutoMovieModelPlaceContact";
import type { IAutoMovieModelPlaceSurface } from "../IAutoMovieModelPlaceSurface";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A place that something touches, of whatever use: it states where it lies, its
 * surface and what it bears, and a motion says what touches it and how.
 *
 * The site follows the joint that carries the part its anchor names, unless
 * `rides` states another. A size may name a part instead of repeating a number
 * that the part's shape already has.
 *
 * @template Id The model's joint and site ids.
 */
export interface IAutoMovieModelSite<
  Id extends string = string,
> extends IAutoMovieModelPlaceContact<Id> {
  /**
   * The surface at which it touches, as the affordance takes it, or one whose
   * sizes parts give.
   */
  surface?: IAutoMovieModelSite.Surface;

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
   * `torus`, it is the length of one of its straight segments, and on a `limb` the
   * length of the limb.
   */
  length?: IAutoMovieModelSite.Size;

  /** Size along the site's `+X`, metres, as the affordance takes it. */
  width?: IAutoMovieModelSite.Size;

  /** Size along the site's `+Z`, metres, as the affordance takes it. */
  depth?: IAutoMovieModelSite.Size;

  /** Positive clear height of an aperture or cavity along the site's `+Y`, metres. */
  height?: IAutoMovieModelSite.Size;

  /**
   * Thickness that what closes on it goes round, metres, as the affordance takes it;
   * a part gives its size along the site's `+Z`. Absent on a `limb`, it is the
   * diameter of the circle with the perimeter of the limb's section.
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

  /** The surface at which a site or a joint touches, by its points or by its sizes. */
  export type Surface =
    | IAutoMovieModelPlaceSurface
    | ISpan
    | IRectangle
    | IRound
    | IFacing;

  /**
   * A straight edge or round bar along the `+X` of the surface, centred on its
   * origin. It becomes a line of two points. A part gives its size along the axes
   * of the surface.
   */
  export interface ISpan extends IAutoMovieModelPlaceSurface.ILaid {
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
  export interface IRectangle extends IAutoMovieModelPlaceSurface.ILaid {
    /** The variant. */
    type: "rectangle";

    /** Size along `+X`, metres. */
    width: Size;

    /** Size along `+Z`, metres. */
    depth: Size;
  }

  /**
   * A circle in the XZ plane of the surface about its origin: the flat face inside it, such
   * as the end of a rod, or with a `thickness` a round bar that runs along it, such as the
   * rim of a wheel. It becomes a patch or a closed line of 24 points, which misses the
   * circle by 0.9 % of its radius. A part gives its size along the axes of the surface.
   */
  export interface IRound extends IAutoMovieModelPlaceSurface.ILaid {
    /** The variant. */
    type: "round";

    /**
     * Radius of the face, or of the circle in the middle of the bar, metres; a part gives half
     * its size along `+Z`.
     */
    radius: Size;

    /**
     * Thickness of the bar, metres; a part gives its size along `+Z`. Absent, it is the face
     * inside the circle.
     */
    thickness?: Size;
  }

  /**
   * The faces of the anchor's part that look one way, such as the back of an animal or
   * the crown of a helmet. They become one flat patch at their middle, outlined by the
   * hull of their corners. A selection without a face is told, and so is one whose faces
   * look away from each other, as those round a pipe do.
   */
  export interface IFacing {
    /** The variant. */
    type: "facing";

    /** The way they look, in the frame of the site and of any length; `+Y` when absent. */
    direction?: IAutoMovieVector3;

    /**
     * Greatest angle between that way and the outward side of a face, degrees.
     *
     * @exclusiveMinimum 0
     * @maximum 90
     */
    within: number;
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
