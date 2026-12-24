import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";
import type { IAutoMovieModelShape } from "./IAutoMovieModelShape";

/**
 * Copies of one element as a single part, laid in rows, scattered by a seed or
 * grown level by level from each other.
 *
 * The part is a solid where its element is one, and then every copy keeps its own
 * convex cells. Copies of a drawn surface are one drawn surface. Copies that have
 * to be named, jointed or weighed apart are a repeat of parts instead.
 *
 * Bricks in half bond, cut to a wall of 2 m by 1 m, are
 *
 *     { type: "pattern",
 *       element: { type: "box", width: 0.25, height: 0.065, depth: 0.12 },
 *       rule: { type: "lattice", step: { x: 0.25, y: 0, z: 0 },
 *         row: { x: 0, y: 0.065, z: 0 }, shifts: [0, 0.5],
 *         fill: { outline: [{ x: -1, y: -0.5 }, { x: 1, y: -0.5 },
 *           { x: 1, y: 0.5 }, { x: -1, y: 0.5 }] } } }
 *
 * and tiles or scales that lap over the row below are the same rule with a
 * tilted, rounded element whose rows are closer than it is long. A bond of
 * several kinds of brick, such as a herringbone, is one part for each kind.
 */
export interface IAutoMovieModelShapePattern {
  /** Discriminator. */
  type: "pattern";

  /**
   * The element before it is copied, in its own frame.
   *
   * It is a shape that stands by itself: one that another part lays, such as a
   * `strap` or a `skin`, an `assembly` and a scattered pattern cannot be copied. A
   * `strut`, `plate` or `oval` runs between points of the element's frame.
   */
  element: IAutoMovieModelShape;

  /** Where the copies stand. */
  rule:
    | IAutoMovieModelShapePattern.ILattice
    | IAutoMovieModelShapePattern.IScatter
    | IAutoMovieModelShapePattern.IGrowth;
}
export namespace IAutoMovieModelShapePattern {
  /**
   * Copies in rows, at one step along a row and one from row to row.
   *
   * The copy of row `r` and column `c` stands at `(c + shift) * step + r * row`,
   * so the first copy of the first row stands on the part's origin where it has no
   * shift.
   */
  export interface ILattice {
    /** Discriminator. */
    type: "lattice";

    /** From one copy of a row to the next, metres. */
    step: IAutoMovieVector3;

    /** From one row to the next, metres. */
    row: IAutoMovieVector3;

    /**
     * How far each row is moved along `step`, as a share of it, and again from the
     * first when the rows go on: `[0, 0.5]` is a half bond. No row is moved when
     * absent.
     *
     * @minItems 1
     */
    shifts?: readonly number[];

    /**
     * Turns every copy in its own place, degrees about X, then the turned Y, then
     * the turned Z, as an anchor's `turn` does.
     */
    turn?: Readonly<Partial<IAutoMovieVector3>>;

    /** Which places of the lattice carry a copy. */
    fill: ICount | IArea;

    /**
     * Copies that can break off one by one, as a fragment of `each: "loose"` takes
     * them: those whose middle, as they are cut, lies in one of these outlines of X
     * and Y, each one convex solid. The other copies hold together, and those that
     * share a whole side are joined into as few convex solids as they fill. None
     * breaks off when absent, and a drawn pattern takes none.
     */
    loose?: readonly (readonly IAutoMovieModelOutlinePoint[])[];
  }

  /** A stated number of rows and columns. */
  export interface ICount {
    /**
     * Copies in each row.
     *
     * @type uint32
     * @minimum 1
     */
    columns: number;

    /**
     * How many rows.
     *
     * @type uint32
     * @minimum 1
     */
    rows: number;
  }

  /** As many rows and columns, to every side of the origin, as cover an area. */
  export interface IArea {
    /** The area's outer ring in the part's plane of X and Y. */
    outline: readonly IAutoMovieModelOutlinePoint[];

    /** Openings in it, which bear no copy. */
    holes?: readonly (readonly IAutoMovieModelOutlinePoint[])[];

    /**
     * What becomes of a copy that crosses the area's edge.
     *
     * - `cut` leaves the part of it over the area, cut square to its face. The
     *   element is a `box`, an `extrusion` or a `sheet`, which has one.
     * - `whole` leaves it uncut where its place lies in the area and leaves it out
     *   where that does not, for an element of any shape.
     *
     * @default "cut"
     */
    edge?: "cut" | "whole";
  }

  /**
   * Copies over a place, each varied by a draw from the seed, the part's id and its
   * own number, so two parts of one declaration differ.
   *
   * The element grows from its base at its origin along `+Y`, with the face it
   * turns up to `+Z`. `place` gives the part's frame, so no connection places it,
   * and it is drawn without mass or collider.
   */
  export interface IScatter {
    /** Discriminator. */
    type: "scatter";

    /**
     * Seed of the arrangement and the variation.
     *
     * @type uint32
     */
    seed: number;

    /** Where the copies stand. */
    place: IRosette | ITwigs | ICover;

    /** Most by which one copy differs from the element; nothing when absent. */
    vary?: IVariation;
  }

  /**
   * Copies round one axis, each turned by the same divergence from the last, such as
   * the rays of a daisy, the blades of a tuft or the petals of a rosette of plaster.
   */
  export interface IRosette {
    /** Discriminator. */
    type: "rosette";

    /** The frame whose `+Y` is the axis and whose `+Z` the first copy leans to. */
    at: IAutoMovieModelAnchor;

    /**
     * How many copies.
     *
     * @type uint32
     * @minimum 1
     */
    count: number;

    /** Turn about the axis from one copy to the next, degrees. */
    divergence: number;

    /** Distance of a base from the axis, metres. */
    radius: ISpread;

    /** Angle of a copy off the axis, degrees: 0 stands upright, 90 lies flat. */
    pitch: ISpread;

    /** Factor on a copy's size; 1 when absent. */
    size?: ISpread;
  }

  /** Copies along the last limbs of a part that grew. */
  export interface ITwigs {
    /** Discriminator. */
    type: "twigs";

    /** The part, a `growth` or a pattern whose rule is one. */
    part: string;

    /**
     * How many copies each twig bears.
     *
     * @type uint32
     * @minimum 1
     */
    count: number;

    /**
     * Where along a twig the first may stand, as a share of it.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    start: number;

    /** Angle of a copy off the twig, degrees. */
    pitch: number;
  }

  /**
   * Copies spread evenly over a part made of convex cells, such as an `ellipsoid`. A
   * face whose plane passes through the part's origin is where the part was cut and
   * bears none.
   */
  export interface ICover {
    /** Discriminator. */
    type: "cover";

    /** The part. */
    part: string;

    /**
     * One-sided area of the copies over the area they stand on. That of a closed
     * element is half its surface, as the leaf area index counts needles.
     *
     * @exclusiveMinimum 0
     */
    index: number;

    /** Angle of a copy off the surface's normal, degrees. */
    pitch: number;
  }

  /** A value that goes from the first copy's to the last one's. */
  export interface ISpread {
    /** The first copy's, the innermost. */
    inner: number;

    /** The last copy's, the outermost. */
    outer: number;
  }

  /** The most by which a copy differs to either side. */
  export interface IVariation {
    /**
     * Share of the size.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    size?: number;

    /** Degrees off the axis, twig or normal. */
    pitch?: number;

    /** Degrees about it. */
    turn?: number;

    /**
     * Most a copy is darker than the part's colour, as a share of it.
     *
     * @minimum 0
     * @maximum 1
     */
    tone?: number;
  }

  /**
   * Limbs that bear limbs, from the part's origin along `+Y`, with one copy of the
   * element on every straight section of every limb.
   *
   * A copy is stretched along its Y from the start of its section to the end, and
   * across it until its point farthest from its Y axis lies at the limb's radius
   * where the section starts. A coral's branch, a cactus's pad and a frost's needle
   * are elements of such a rule.
   */
  export interface IGrowth {
    /** Discriminator. */
    type: "growth";

    /**
     * Seed of every draw.
     *
     * @type uint32
     */
    seed: number;

    /**
     * The first limb, then the limbs each level bears, or one limb that bears
     * smaller ones like itself. Lengths and the first radius are in metres.
     */
    levels: readonly ILimb[] | ISimilar;

    /** Turns the limbs toward a direction as they grow. */
    pull?: IPull;
  }

  /** Levels that repeat the first one at a smaller size. */
  export interface ISimilar {
    /** The first limb, whose `bears` every level but the last repeats. */
    limb: ILimb;

    /**
     * A level's length over the length of the one that bears it.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    length: number;

    /**
     * A limb's radius over the radius of what bears it there.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * The shortest length a level may have, metres. No level follows the last one
     * that is as long.
     *
     * @exclusiveMinimum 0
     */
    end: number;
  }

  /** The limbs of one level. */
  export interface ILimb {
    /**
     * Length, in the unit of the growth.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * Radius at the base: the first limb's in the unit of the growth, every other
     * level's as a share of what bears it there.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Share of the radius that it loses to its end. At 1 it runs out to a point.
     *
     * @minimum 0
     * @maximum 1
     */
    taper: number;

    /**
     * Most by which each section turns from the one before, degrees. One thinner than
     * one unit of the growth turns more, as the inverse of the root of its radius.
     */
    gnarl: number;

    /** Turn about the limb from one section to the next, degrees. */
    twist: number;

    /**
     * Straight sections.
     *
     * @type uint32
     * @minimum 1
     */
    sections: number;

    /** The next level's limbs on each of these. The last level bears none. */
    bears?: IBearing;

    /**
     * Whether its end goes on as one more limb of the next level, as thick as it ends.
     * The last level does not.
     *
     * @default false
     */
    goesOn?: boolean;
  }

  /** Where a limb bears the next level's. */
  export interface IBearing {
    /**
     * How many.
     *
     * @type uint32
     */
    count: number;

    /**
     * Where along the limb the first may stand, as a share of it.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    start: number;

    /** Angle off the limb, degrees. */
    angle: number;

    /**
     * Share of its length that one borne at the end lacks against one at the base, and
     * in between by where it stands. All are as long when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    shorter?: number;
  }

  /** What turns limbs as they grow, such as light or their weight. */
  export interface IPull {
    /** Toward where, in the part's frame. */
    direction: IAutoMovieVector3;

    /**
     * Turn per section of a limb whose radius is one unit of the growth, degrees; a
     * thinner one turns more, as the inverse of its radius. Negative turns away.
     */
    strength: number;
  }
}
