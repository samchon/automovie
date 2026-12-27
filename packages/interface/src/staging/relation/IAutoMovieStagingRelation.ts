import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieDirections } from "../term/IAutoMovieDirections";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";
import type { IAutoMovieStagingTolerance } from "../term/IAutoMovieStagingTolerance";
import type { IAutoMovieStagingLoad } from "./IAutoMovieStagingLoad";
import type { IAutoMovieStagingRelationEdge } from "./IAutoMovieStagingRelationEdge";

/**
 * Something between two frames that holds for a time: a touch, a support, an
 * attachment, a load that is carried.
 *
 * It begins only where its two frames meet within the tolerance, it is read at
 * every moment of its interval, and it exists at no other moment. Neither body
 * is the holder. `lead` tells which one gives the motion.
 *
 * Both frames may belong to one body, which then holds itself.
 *
 * Several relations may join one body at the same time. When one ends while
 * another goes on, their intervals overlap or share a moment. A gap leaves the
 * body to its weight.
 */
export interface IAutoMovieStagingRelation
  extends IAutoMovieCompilerNode, IAutoMovieStagingStatement.IWish {
  /** The variant. */
  readonly type: "relation";

  /** When it holds. */
  readonly during: IAutoMovieStagingInterval;

  /** The first frame, which gives the axes. */
  readonly a: IAutoMovieFrameReference;

  /** The second frame. */
  readonly b: IAutoMovieFrameReference;

  /**
   * What meets.
   *
   * - `frames`: the two frames themselves, axis by axis. Two sites whose
   *   outward normals face each other are half a turn apart, so one of them is named
   *   through an offset frame with that turn. About `+X` both `+X` run the same way and
   *   both `+Z` against each other, about `+Z` the reverse.
   * - `surfaces`: the nearest points of the two sites' surfaces. `b` is read after
   *   half a turn about its `+X`, so at 0 both surfaces lie on each other and
   *   face each other. The point of touch may wander over both. A held `x` or `z` then
   *   means that the surfaces do not slip, so a round one rolls. An open one lets them
   *   slide.
   */
  readonly meet: "frames" | "surfaces";

  /**
   * What holds in each direction. Absent, what site `a` states, then what site
   * `b` states, then all six at 0.
   */
  readonly hold?: IAutoMovieDirections;

  /**
   * Number of enclosing scopes to leave before resolving moment references
   * carried inside `hold` (such as `kept.at`). Absent, 0.
   *
   * @minimum 1
   * @multipleOf 1
   */
  readonly holdOuter?: number;

  /**
   * How it begins. Absent, both frames have already met with equal speeds, and
   * a difference beyond the tolerance is reported.
   */
  readonly begin?: IAutoMovieStagingRelationEdge;

  /** How it ends. Absent, at once and without a push. */
  readonly end?: IAutoMovieStagingRelationEdge;

  /**
   * Share of the place of `b` that `a` gives, from 0 to 1. At 1 `b` follows
   * `a`, at 0 `a` follows `b`. The shares of all relations that give one body
   * its place sum to 1 at every moment.
   *
   * Absent, a body that is fixed leads, then one with a path of its own, then the
   * one that is nearer to what bears both. A change from one leader to the next
   * runs smoothly over the overlap. When none of these decides, neither leads:
   * both give way as it costs least, and several relations that place one body
   * have equal shares.
   */
  readonly lead?: IAutoMovieStagingScalar;

  /** What it carries. Absent, what the mechanics of the bodies ask of it. */
  readonly load?: IAutoMovieStagingLoad;

  /**
   * Coefficient of friction. Absent, the one that both sites' materials give.
   *
   * @minimum 0
   */
  readonly friction?: number;

  /**
   * Seconds in which two frames that stand apart at the begin are drawn together, such as
   * a seam or a lace. It is read for a hold on a loose part. Absent, they have met, or
   * `begin` tells how they do.
   *
   * @minimum 0
   */
  readonly closes?: number;

  /**
   * Where along a cord it holds, when the site of one of the two frames lies on a cord.
   * Absent, it holds the points that the site names.
   */
  readonly cord?: IAutoMovieStagingRelation.ICord;

  /** Its own tolerance. An absent member is the staging's. */
  readonly tolerance?: IAutoMovieStagingTolerance;

  /**
   * Sub-intervals within `during` during which this relation does not hold.
   *
   * The compiler splits `during` into the complementary active spans between
   * these exclusions, applying `begin` and `end` at each exclusion boundary.
   * Inside a cycle, an exclusion whose `to` lies in the next pass wraps across
   * the pass boundary. Absent or empty, the relation holds continuously across
   * `during`.
   */
  readonly except?: readonly IAutoMovieStagingInterval[];

  /**
   * Membership in an ordered relation chain within the enclosing scope.
   *
   * Among relations sharing `chain.key` in declaration order, each relation's
   * interval ends at the next relation's `chain.leave` (or its `during.from`
   * when `leave` is absent) if earlier than its own `during.to`. The last
   * relation in the chain keeps its declared `during.to`. Absent, independent.
   */
  readonly chain?: IAutoMovieStagingRelation.IChain;
}
export namespace IAutoMovieStagingRelation {
  /** Ordered chain link that bounds the preceding relation with the same key. */
  export interface IChain {
    /**
     * Scope-local chain identifier shared by successive relations of one end.
     *
     * @minLength 1
     */
    readonly key: string;

    /**
     * Moment at which the preceding relation in the chain ends. Absent, this
     * relation's `during.from`.
     */
    readonly leave?: IAutoMovieStagingInterval["from"];
  }

  /** A place along a cord that is held. */
  export interface ICord {
    /**
     * Metres of the cord without strain, from its first point to the place. It may change
     * over time, so a hand can take up a rope and a drum can wind a cable.
     */
    readonly at: IAutoMovieStagingScalar;
  }
}
