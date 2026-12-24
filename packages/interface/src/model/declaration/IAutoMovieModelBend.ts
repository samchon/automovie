import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";

/**
 * A slender part as links on hinges, such as a vaulting pole that bows between its planted
 * end and the upper hand, a fishing rod, the limb of a bow, a rail under a gymnast or a belt
 * that closes.
 *
 * The part has a course: a `strut`, a `path`, a `bar`, a `plate`, an `oval` with flat ends, a
 * solid `loft`, a `box` along its longest side or a `cylinder` along its axis. Each cell of
 * it is cut into links of equal length. It bends from `start` over `length`, and what lies
 * before and beyond keeps its form and goes with the first and the last link.
 *
 * The links are numbered from zero in the part's feature order from the first end. The
 * hinge `<id>1` joins the first two; each hinge carries the link on the side away from what
 * is `held` and rides the next hinge toward it. A joint, site or line on the part moves with
 * the link it lies on, and a `materialPart` that names the part means that link.
 */
export interface IAutoMovieModelBend {
  /** What the hinges' ids start with, as `bend` gives `bend1`. */
  id: string;

  /** The part that bends. */
  part: string;

  /**
   * Where on the course the bending length begins, metres from the part's first end, as at
   * the first post under a rail that reaches past it.
   *
   * @default 0
   * @minimum 0
   */
  start?: number;

  /**
   * Length that bends, metres along the course from `start`, at most what the part has
   * there. Absent, all of it.
   *
   * @exclusiveMinimum 0
   */
  length?: number;

  /**
   * The direction it bends about, in the part's own axes, of any nonzero length
   * but not along the part. A positive travel turns the first end right-handed
   * about it.
   */
  about: IAutoMovieVector3;

  /**
   * Least distance between the two ends of what bends, as a share of `length`,
   * when its ends are pressed together. The curvature that a straight even bar then has at
   * its middle limits every hinge, either way from rest. State this, `turn` or `sag`.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  shortest?: number;

  /**
   * The angles of all hinges at the greatest bend, added up without their signs, degrees: 90
   * for a bar whose free end then stands square to the held one, 360 for a straight belt that
   * closes. State this, `shortest` or `sag`.
   *
   * @exclusiveMinimum 0
   */
  turn?: number;

  /**
   * How far the place of it that moves the most goes from where it is at rest at the greatest
   * bend, metres. With both ends held, only the way across the line between them counts, as
   * the sag of a loaded rail is measured. Otherwise it is the whole way, as of the tip of a
   * branch. State this, `shortest` or `turn`.
   *
   * @exclusiveMinimum 0
   */
  sag?: number;

  /**
   * Longest link, metres: what bends is halved while its links are longer.
   *
   * @exclusiveMinimum 0
   */
  longest: number;

  /**
   * Most times it is halved, which may leave longer links.
   *
   * @type uint32
   */
  halvings: number;

  /**
   * What stays where the part stands: an end of the bending length, the place at a share of it
   * such as the grip of a bow, or `both` ends. With `both`, the first end stays on its place and turns
   * there, and the last one stays on the line between them and comes nearer, as a rail on two
   * posts does. That needs `by`.
   *
   * @default "last"
   */
  held?: "first" | "last" | "both" | number;

  /**
   * How the bend is spread, by the share of `length` from `start`, linear between
   * two rows and constant beyond them. Only the ratio of the numbers counts, and a
   * negative one bends the other way. Absent, it is even, as in a belt that curls up.
   *
   * An even bar bends as the moment on it does. Pulled at its free first end it has
   * `[{ at: 0, bend: 0 }, { at: 1, bend: 1 }]`, loaded in the middle between two posts
   * `[{ at: 0, bend: 0 }, { at: 0.5, bend: 1 }, { at: 1, bend: 0 }]`, and with both
   * ends clamped `[{ at: 0, bend: -1 }, { at: 0.5, bend: 1 }, { at: 1, bend: -1 }]`. What is
   * thinner there has a greater number.
   *
   * @minItems 1
   */
  form?: readonly IAutoMovieModelBend.IRow[];

  /**
   * The coordinate that says how far it is bent. Absent, each hinge is free, as in what is
   * moved by its contacts or by the staging.
   */
  by?: IAutoMovieModelBend.ILeader;

  /**
   * Parts that stand on it and go along, each with the link nearest to its middle: the
   * guides of a rod, the plates of a bar.
   */
  carries?: readonly string[];
}
export namespace IAutoMovieModelBend {
  /** How much it bends at one place. */
  export interface IRow {
    /**
     * Share of `length` from `start`, strictly rising from row to row.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /** Its curvature there, against that of the other rows. */
    bend: number;
  }

  /** What bends it. */
  export interface ILeader {
    /** A joint, a share or a channel of the model. */
    coordinate: IAutoMovieRigCoordinate;

    /**
     * Value at which it is bent the most, not 0. It is at rest at 0, bends in proportion
     * between them and the other way at the opposite sign.
     */
    full: number;
  }
}
