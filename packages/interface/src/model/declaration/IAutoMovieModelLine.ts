import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A line laid again between its two ends at every joint value: round, such as a
 * bowstring, a sling's cord or a trace, or flat, such as a strap or an elastic
 * band. It is tight, or hangs where it is longer than its way.
 *
 * It runs through the guides and over the round bodies of `through`, on the
 * shortest way that passes them in order when tight. A hanging stretch keeps
 * its share of the length as it meets more supports. It follows their surface
 * to a tangent departure. Where the vertical curve would still enter a support,
 * its plane can turn about the chord while keeping both ends and its length.
 */
export interface IAutoMovieModelLine {
  /** Id of the part that draws the line, unique among the parts. */
  id: string;

  /** One end; its orientation is ignored. */
  from: IAutoMovieModelLine.IEnd;

  /** The other end; its orientation is ignored. */
  to: IAutoMovieModelLine.IEnd;

  /**
   * What the line passes between its ends, in order. A clothes line runs through
   * the rings of its posts, and a hoist's rope over its sheaves.
   */
  through?: readonly IAutoMovieModelLine.IPass[];

  /**
   * Radius in metres. State this or `section`.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;

  /** A flat line in place of a round one. */
  section?: IAutoMovieModelLine.ISection;

  /**
   * Rest length in metres with what runs on beyond its ends. Where the way is
   * shorter, the line is slack and hangs down along the model's `-Y`, in the curve
   * of a limp line of even weight. Absent, it is never slack. A line that is too
   * short for its way is drawn along it all the same, with a warning at rest.
   *
   * @minimum 0
   */
  length?: number;

  /**
   * The free stretches that take the slack, counted from 0 at `from`: one before
   * the first pass, one between each two and one after the last. A body that the
   * line does not touch parts no stretch. Absent, all take it by their length.
   */
  hangs?: readonly number[];

  /**
   * Flat sRGB swatch; a mid grey when absent.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  color?: string;

  /**
   * Microfacet roughness, from 0 for a mirror to 1 for a matte line; 0.8 with a
   * warning when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  roughness?: number;

  /**
   * Density relative to the parts; 1 when absent.
   *
   * @exclusiveMinimum 0
   */
  density?: number;

  /**
   * Measured share of the total mass, as a part states it.
   *
   * @minimum 0
   */
  share?: number;

  /**
   * What was measured of its matter. With it a line that has a `length` can sag,
   * swing and be pushed aside, and its weight is that of its own mass. Absent,
   * the line is drawn between its ends and no more.
   */
  matter?: IAutoMovieModelLine.IMatter;

  /**
   * Greatest distance in metres by which the pieces of a line with `matter` and a
   * `length` may leave the curve in which it hangs, also in the drawing. A smaller one makes more pieces.
   * Absent, the pieces follow from its stiffness, and a warning tells how far they can
   * miss.
   *
   * @exclusiveMinimum 0
   */
  deviation?: number;
}

/** Where a line is made fast, and how a flat one lies. */
export namespace IAutoMovieModelLine {
  /**
   * The rectangle across a flat line, with its width axis orthogonalized against
   * the line direction.
   */
  export interface ISection {
    /**
     * The wider side of the rectangle, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Its other side, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * The direction the width lies along, of any nonzero length, made square to
     * the line at every joint value. It is read in the axes in which `from` reads
     * its `offset`, or in its site's for a `contact`, and turns with what `from` is
     * fixed to. The width cannot lie along the line itself.
     */
    across: IAutoMovieVector3;
  }

  /** How the whole cross section of a line resists a change of its shape. */
  export interface IMatter {
    /**
     * Force for each unit of strain, newtons. `null` cannot be stretched.
     *
     * @exclusiveMinimum 0
     */
    stretch: number | null;

    /**
     * Resistance to bending, newton square metres. 0 is limp.
     *
     * @minimum 0
     */
    bend: number;

    /**
     * Resistance to twisting, newton square metres.
     *
     * @minimum 0
     */
    twist: number;

    /**
     * Share of a remaining speed that is lost in a second by its own damping.
     *
     * @minimum 0
     */
    damping: number;

    /** The publication or test of each value, and what it measured. */
    source: string;
  }

  /** A guide the line runs through, or a round body it runs over. */
  export interface IPass {
    /** The guide point or body centre. The body moves with the frame carrying this point. */
    at: IAutoMovieModelAnchor;

    /** The body. Absent, the line runs through the point itself. */
    round?: IRound;
  }

  /**
   * A sphere, or a cylinder without an end, such as the groove of a sheave. A line
   * whose neighbouring place lies inside the body runs on as if there were none.
   */
  export interface IRound {
    /**
     * Distance from the centre or axis to the line's centreline at contact,
     * metres. Add the line's radius or half its flat thickness to the radius
     * of the guide surface.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Additional radial clearance of the centreline, metres. State zero to
     * check the given radius itself. Reports an unmet clearance on the drawn
     * path, including both overhangs, without moving a fixed end. A cylinder
     * is checked along its entire axis. Absent, no check is requested.
     *
     * @minimum 0
     */
    clearance?: number;

    /**
     * Direction of the cylinder's axis, of any nonzero length, read in the axes in
     * which `at` reads its `offset`. Absent, the body is a sphere.
     */
    axis?: IAutoMovieVector3;

    /**
     * Direction from the centre to the side on which the line passes, in the same
     * axes. Where the straight way already runs there, the line touches nothing.
     * Absent, it goes the shorter way round.
     */
    side?: IAutoMovieVector3;

    /**
     * Friction between the line and this surface. Absent, the guide redirects
     * the line without transferring tangential force. A dynamic response
     * requires the line's matter, positive rest length and positive mass.
     */
    drive?: IDrive;
  }

  /**
   * Friction at a round guide.
   *
   * Slip is relative to the moving surface at the contact point, including
   * rotation of the frame carrying the guide. Without contact there is no force.
   */
  export interface IDrive {
    /**
     * Dimensionless coefficient of static friction. Zero allows free sliding.
     *
     * @minimum 0
     */
    readonly friction: number;

    /**
     * Dimensionless coefficient of sliding friction, at most `friction`.
     * Omit to use `friction` for both.
     *
     * @minimum 0
     */
    readonly sliding?: number;
  }

  /** A line's end, optionally held by a site. */
  export interface IEnd extends IAutoMovieModelAnchor {
    /**
     * For an anchor with a `contact`, the metres the line runs on beyond the
     * site. The site's `+X` then follows the line.
     *
     * @minimum 0
     */
    overhang?: number;
  }
}
