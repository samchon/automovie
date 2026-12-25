import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";
import type { IAutoMovieModelShape } from "./IAutoMovieModelShape";
import type { IAutoMovieModelShapeLoft } from "./IAutoMovieModelShapeLoft";

/**
 * One thing repeated by a rule as a single part: copies of an element laid in
 * rows, scattered by a seed or grown from each other by a grammar, or lines
 * that are strung over a panel or grown and drawn through.
 *
 * Copies that have to be named, jointed or weighed apart are a repeat of parts
 * instead.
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
 *
 * A square net on a hexagonal frame has no element, for its strings run through:
 *
 *     { type: "pattern", rule: { type: "strings", width: 0.002, depth: 0.002,
 *       panel: { outline: [{ center: { x: 0, y: 0 }, radii: { x: 1, y: 1 },
 *         from: 0, to: 360, segments: 6 }] },
 *       families: [{ along: { x: 0, y: 1 }, pitch: 0.05 },
 *         { along: { x: 1, y: 0 }, pitch: 0.05 }] } }
 *
 * and a net whose meshes have another form, such as hexagons, lays one mesh in
 * rows.
 */
export type IAutoMovieModelShapePattern =
  | IAutoMovieModelShapePattern.ICopies
  | IAutoMovieModelShapePattern.IRuns;
export namespace IAutoMovieModelShapePattern {
  /**
   * Copies of one element.
   *
   * The part is a solid where its element is one, and then every copy keeps its own
   * convex cells. Copies of a drawn surface are one drawn surface.
   */
  export interface ICopies {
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
    rule: ILattice | IScatter | IGrowth;
  }

  /**
   * Lines without an element, each drawn through from its start to its end as one
   * skin. It has no mass and no collider.
   */
  export interface IRuns {
    /** Discriminator. */
    type: "pattern";

    /** Where the lines run and how thick they are. */
    rule: IStrings | IRound;
  }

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

    /**
     * Darkens each copy by the share of light from straight above that the copies
     * over it take. Absent draws all of them fully lit.
     */
    shade?: IShade;

    /**
     * The stem each copy turns on in the wind, which is not drawn. The compiler
     * adds the element's area and publishes the beam as the model's `stems`.
     * Absent, the copies keep still.
     */
    stem?: IStem;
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

  /** Copies along limbs of a part that grew. */
  export interface ITwigs {
    /** Discriminator. */
    type: "twigs";

    /** The part, a pattern whose rule is a `growth`. */
    part: string;

    /**
     * The kind of limb that bears them, a name in the growth's `limbs`. Absent, every
     * limb that bears no other.
     */
    limb?: string;

    /**
     * How many copies each of these limbs bears.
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

    /**
     * Measures the element in the unit of the growth's limbs: each copy is
     * multiplied by the growth's height over the top it grew to, so the copies keep
     * their size against the limbs. In metres when absent.
     */
    scaled?: boolean;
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
     * Degrees by which a copy bends about its X axis over its whole height, further
     * than the element does.
     */
    bend?: number;

    /**
     * Most a copy is darker than the part's colour, as a share of it.
     *
     * @minimum 0
     * @maximum 1
     */
    tone?: number;
  }

  /** How the light among scattered copies is worked out. */
  export interface IShade {
    /**
     * Side of the square columns the copies' area is averaged over, metres.
     *
     * @exclusiveMinimum 0
     */
    cell: number;
  }

  /**
   * A copy's stem as a tapered beam: the measures and the material that no drawn
   * shape gives, each from a measurement.
   */
  export interface IStem {
    /**
     * Metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The radius at its base, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * The radius where it meets the copy, metres; `radius` when absent.
     *
     * @exclusiveMinimum 0
     */
    tip?: number;

    /**
     * Young's modulus, pascals.
     *
     * @exclusiveMinimum 0
     */
    stiffness: number;

    /**
     * Kilograms per cubic metre.
     *
     * @exclusiveMinimum 0
     */
    density: number;

    /**
     * The damping ratio of the copy's turn on it.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    damping: number;
  }

  /**
   * Limbs that bear limbs, from the part's origin along `+Y`, with one copy of the
   * element on every straight section of every limb.
   *
   * It is a grammar: `limbs` names the kinds of limb and says what each bears, so a
   * kind that bears its own makes a form that repeats itself at a smaller size, and
   * kinds that bear others make a trunk, its boughs and their twigs. A limb that
   * forks in two opposite halves of its size is
   *
   *     { type: "growth", seed: 1, first: "stem", radius: 0.1, rounds: 3,
   *       limbs: { stem: { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 1,
   *         bears: [{ limb: "stem", count: 2, start: 1, angle: 40, size: 0.5,
   *           around: { from: 0, step: 180 } }] } } }
   *
   * and a palm is a trunk that bears its fronds at `start: 1`, each a limb that bears
   * leaflets.
   *
   * A copy is stretched along its Y from the start of its section to the end, and
   * across it until its point farthest from its Y axis lies at the limb's radius
   * where the section starts. A coral's branch, a cactus's pad and a frost's needle
   * are elements of such a rule.
   *
   * Every limb draws from a stream of its own, by its place on what bears it, so a
   * changed kind leaves the limbs before it as they were.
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

    /** The kinds of limb, by names of the author's. */
    limbs: Readonly<Record<string, ILimb>>;

    /**
     * The kind that grows from the origin, or all that stands there together, such as
     * the fronds of a fern or the blades of a tuft. These have no way along a limb,
     * so `start`, `end` and `shorter` do nothing in them.
     */
    first: string | readonly IBearing[];

    /**
     * Radius at the origin, in the unit of the growth. The first limb has it at its
     * base, and every other radius is a share of what bears it.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Most limbs from the origin to a tip, the first one counted. A kind that bears its
     * own goes on until here or `least`.
     *
     * @type uint32
     * @minimum 1
     */
    rounds: number;

    /**
     * Shortest limb that still grows, in the unit of the growth; any length when
     * absent.
     *
     * @exclusiveMinimum 0
     */
    least?: number;

    /**
     * Most straight sections of all limbs together. Limbs nearer the origin grow
     * first, and those that no longer fit are left out and told. Bounded by the
     * memory of the drawing when absent.
     *
     * @type uint32
     * @minimum 1
     */
    most?: number;

    /** How far it has grown; fully when absent. */
    age?: IAge;

    /** The closed form it is trimmed to, such as a hedge's; untrimmed when absent. */
    within?: IWithin;

    /** Turns the limbs toward a direction as they grow. */
    pull?: IPull;

    /**
     * Gives the growth its metres, so its limbs may have a unit of their own, as a
     * preset's do. Absent, their lengths and the first radius are in metres.
     */
    fit?: IFit;
  }

  /**
   * How far a growth has come. A limb's length extends from nothing to its own, and
   * those that others bear begin later than what bears them.
   */
  export interface IAge {
    /**
     * 0 has not come up, 1 is fully grown.
     *
     * @minimum 0
     * @maximum 1
     */
    stage: number;

    /**
     * How much later, in `stage`, each limb begins than the one that bears it. Times
     * one less than `rounds` it stays below 1, or the last limbs would never begin.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    onset: number;
  }

  /**
   * The form a growth is trimmed to. A limb ends where it leaves the form, and what it
   * would bear beyond is not grown.
   */
  export interface IWithin {
    /** A closed shape that stands by itself, in metres. */
    shape: IAutoMovieModelShape;

    /** Where its own origin lies, metres from that of the growth; there when absent. */
    at?: Readonly<Partial<IAutoMovieVector3>>;
  }

  /** The size a growth is brought to, its limbs taken as round. */
  export interface IFit {
    /**
     * Height of its highest point over its base, metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * Radius at its base, metres. Every other radius keeps its share of it.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * Twice the distance of its farthest point from the axis, metres; as it grew
     * when absent.
     *
     * @exclusiveMinimum 0
     */
    width?: number;
  }

  /** The limbs of a growth drawn round, each as one skin from end to end. */
  export interface IRound extends Omit<IGrowth, "limbs"> {
    /** As those of a growth. */
    limbs: Readonly<Record<string, IRoundLimb>>;
  }

  /** One kind of limb, drawn round. */
  export interface IRoundLimb extends ILimb {
    /**
     * Flat sides around it. Absent, the fewest within a millimetre of each limb's own
     * thickness, with a multiple of four, so a thin twig gets four.
     *
     * @type uint32
     * @minimum 3
     */
    sides?: number;
  }

  /** One kind of limb. */
  export interface ILimb {
    /**
     * Length, in the unit of the growth, of one at its full size.
     *
     * @exclusiveMinimum 0
     */
    length: number;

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

    /** What it bears, nothing when absent. */
    bears?: readonly IBearing[];
  }

  /**
   * Limbs of one kind that a limb bears.
   *
   * `{ limb: "stem", start: 1 }` carries a limb on at its end, as thick as it ends.
   */
  export interface IBearing {
    /**
     * Names the draws of these limbs, so that they stay as they are when others are
     * stated before them. Their place in the list when absent.
     */
    id?: string;

    /** Their kind, a name in `limbs`. */
    limb: string;

    /**
     * How many.
     *
     * @type uint32
     * @default 1
     */
    count?: number;

    /**
     * Where along the limb the first may stand, as a share of it.
     *
     * @minimum 0
     * @maximum 1
     * @default 0
     */
    start?: number;

    /**
     * Where along it the last may stand, as a share of it. At `start` all of them stand
     * in one whorl.
     *
     * @minimum 0
     * @maximum 1
     * @default 1
     */
    end?: number;

    /**
     * Angle off the limb, degrees.
     *
     * @default 0
     */
    angle?: number;

    /**
     * Radius at the base as a share of what bears it there.
     *
     * @exclusiveMinimum 0
     * @default 1
     */
    radius?: number;

    /**
     * Their size over that of the limb that bears them. It multiplies their length and
     * is passed on to all that they bear.
     *
     * @exclusiveMinimum 0
     * @default 1
     */
    size?: number;

    /**
     * Share of that size that one borne at the end lacks against one at the base, and
     * in between by where it stands. All are as large when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    shorter?: number;

    /**
     * Sets them at even steps, as leaves and scales stand on a stem. Absent, the seed
     * spreads them along the limb and round it.
     */
    around?: IAround;

    /**
     * Share of them that grow, by the seed; all when absent.
     *
     * @minimum 0
     * @maximum 1
     */
    chance?: number;

    /** Most by which one differs from the others; nothing when absent. */
    vary?: ILimbVariation;
  }

  /**
   * Limbs at even steps: the first at `start`, the last at `end`, each turned about the
   * limb from the one before.
   */
  export interface IAround {
    /** The first one's turn about the limb, degrees. */
    from: number;

    /**
     * Turn from each to the next, degrees: 180 sets them in two rows and about 137.5
     * in a spiral.
     */
    step: number;
  }

  /** The most by which a borne limb differs to either side. */
  export interface ILimbVariation {
    /**
     * Share of its size.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    size?: number;

    /** Degrees off the limb that bears it. */
    angle?: number;

    /** Degrees about it. */
    turn?: number;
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

  /**
   * Families of strings over one panel, such as a tennis net, the string bed of a
   * racket, a fence, a hammock or the basket under a hoop.
   *
   * The strings of a family run one way at equal gaps, and two families or more
   * cross. One rope along a line of its own is an `extrusion` with a `course`.
   */
  export interface IStrings {
    /** Discriminator. */
    type: "strings";

    /**
     * A string's width in the panel's surface, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * A string's depth square to the surface, metres.
     *
     * @exclusiveMinimum 0
     */
    depth: number;

    /** What the strings cover. */
    panel: IOpening | ISurface;

    /**
     * The families of strings.
     *
     * @minItems 1
     */
    families: readonly IFamily[];

    /**
     * Weaves the strings: at every crossing one passes half its depth before the
     * surface and the other half its depth behind it, and by turns along each string.
     * Round a closed surface the turns meet where every family has an even number of
     * gaps. Without it every string stays at its `offset`.
     */
    weave?: true;
  }

  /**
   * A flat opening in the part's plane of X and Y. Every string is straight and ends on
   * the outline, and the outline itself has none.
   */
  export interface IOpening {
    /**
     * The outline. On one whole ellipse the strings end on the ellipse itself, not on
     * the edges it is drawn with.
     */
    outline: readonly IAutoMovieModelOutlinePoint[];

    /** Openings in it, which no string crosses. */
    holes?: readonly (readonly IAutoMovieModelOutlinePoint[])[];
  }

  /**
   * A surface through sections, as a `loft` without a thickness: two edges for a net
   * between four corners, level rings for a basket. It is ruled straight from each
   * point of a section to the same point of the next, and its front is on the side
   * from which the points run to the right where the sections run up.
   */
  export interface ISurface {
    /**
     * The sections in order, metres, with equal point counts of two or more.
     *
     * @minItems 2
     */
    sections: readonly IAutoMovieModelShapeLoft.Section[];

    /** Joins the last point of each section to its first; open when absent. */
    closed?: boolean;
  }

  /** Strings that run one way at equal gaps. State `pitch` or `gaps`. */
  export interface IFamily {
    /**
     * The way the strings run, of any length. On an opening these are X and Y. On a
     * surface X is a share of the way along a section and Y a share of the way from the
     * first section to the last, so `{ x: 0, y: 1 }` runs from section to section,
     * `{ x: 1, y: 0 }` along them, and `{ x: 0.25, y: 1 }` gains a quarter of a section
     * on its way.
     */
    along: IAutoMovieVector2;

    /**
     * Greatest distance between neighbouring strings, metres: square to them on an
     * opening, along the sections or from section to section on a surface. As few
     * equal gaps as keep it are laid.
     *
     * @exclusiveMinimum 0
     */
    pitch?: number;

    /**
     * Equal gaps over the panel. An opening has one string fewer, for its own edges
     * have none. A surface has strings on both its edges too, and as many as gaps
     * round a closed one.
     *
     * @type uint32
     * @minimum 1
     */
    gaps?: number;

    /** How far the strings stand before the surface, metres; on it when absent. */
    offset?: number;

    /** Lowers both ends of every string, as they enter a frame; level when absent. */
    seat?: ISeat;
  }

  /** The lowered end of a string. */
  export interface ISeat {
    /**
     * Length over which a string descends to its end, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /** How far its end lies behind the rest, metres. */
    depth: number;
  }
}
