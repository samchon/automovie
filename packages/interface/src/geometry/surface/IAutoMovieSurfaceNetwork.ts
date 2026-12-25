import type { IAutoMovieSurfaceNetworkCurveEdge } from "../curve/IAutoMovieSurfaceNetworkCurveEdge";
import type { IAutoMovieVector3 } from "../primitive/IAutoMovieVector3";
import type { IAutoMovieSurfaceNetworkSweepEdge } from "../sweep/IAutoMovieSurfaceNetworkSweepEdge";
import type { IAutoMovieSurfaceNetworkSweepNode } from "../sweep/IAutoMovieSurfaceNetworkSweepNode";
import type { IAutoMovieSurfaceNetworkSweepPatch } from "../sweep/IAutoMovieSurfaceNetworkSweepPatch";
import type { IAutoMovieSweep } from "../sweep/IAutoMovieSweep";
import type { IAutoMovieSurfaceNetworkBridgePatch } from "./IAutoMovieSurfaceNetworkBridgePatch";
import type { IAutoMovieSurfaceNetworkCoonsPatch } from "./IAutoMovieSurfaceNetworkCoonsPatch";
import type { IAutoMovieSurfaceNetworkFreeNode } from "./IAutoMovieSurfaceNetworkFreeNode";
import type { IAutoMovieSurfaceNetworkTransitionPatch } from "./IAutoMovieSurfaceNetworkTransitionPatch";

/**
 * A surface built from sweeps and curves and divided into four-sided patches,
 * which `sampleSurfaceNetwork` samples into one quad control cage at
 * any tier.
 *
 * Every patch is a grid in its own coordinates `(s, t)`, both from 0 to 1, and
 * its faces wind counterclockwise seen from outside when `s` runs to the right
 * and `t` up. Four rules fill a patch:
 *
 * - `sweep`: a rectangle of one sweep's `(u, v)` domain, with `s` along `v` and
 *   `t` along `u`. Patches of the same sweep that share a side share its
 *   vertices, so a sweep divided into patches around an opening stays one
 *   surface; a patch spanning a full turn of `v` closes on itself.
 * - `coons`: the bilinearly blended Coons patch of four boundary edges, each a
 *   network curve or a line of a sweep's domain, for regions bounded by a curve
 *   network, such as the ring of patches between a loop and the hole it
 *   surrounds. Neighbouring patches that name the same edge share it.
 * - `bridge`: rows of cubic Hermite curves between two closed loops of equal
 *   count, leaving the first loop and arriving at the second along stated
 *   directions, the explicit rule that blends a branch out of an opening or
 *   joins two sweeps.
 * - `transition`: a band of a sweep's domain whose column count changes from its
 *   start ring to its end ring by 2-to-1 quad reduction strips, the way a tube
 *   gains or sheds columns along its length; extraordinary vertices can still
 *   perturb its limit curvature.
 *
 * An opening is a region no patch covers. Its boundary stays a boundary of the
 * cage, which a bridge or a ring can then take up. Edges carry their segment
 * count per tier, and a patch's opposite sides must have equal counts, so each
 * tier has one fixed topology whatever the sweeps' shapes. Positions are
 * metres.
 */
export interface IAutoMovieSurfaceNetwork {
  /** Sweeps by name. */
  sweeps: Record<string, IAutoMovieSweep>;

  /** Points curves start and end at, by name; omitted, none. */
  nodes?: Record<string, IAutoMovieSurfaceNetwork.INode>;

  /** Curves between nodes, by name; omitted, none. */
  curves?: Record<string, IAutoMovieSurfaceNetwork.ICurve>;

  /**
   * The patches, in the order their faces are emitted; bridges are filled after
   * every other patch.
   */
  patches: IAutoMovieSurfaceNetwork.IPatch[];

  /**
   * Closed loops whose vertices are reported, and optionally pinned, such as a
   * junction a neighbouring part shares; omitted, none.
   */
  rings?: IAutoMovieSurfaceNetwork.IRing[];
}

/** Data and callback contracts shared by the SurfaceNetwork operations. */
export namespace IAutoMovieSurfaceNetwork {
  /**
   * Segment count by the name of a tier.
   *
   * The author names any number of tiers, and every count of a network states
   * each of them. All tiers address the same surface coordinates, so a point, a
   * texture or a garment placed on one maps onto every other.
   */
  export type ICounts = Readonly<Record<string, number>>;

  /**
   * A node: a free point, or a point of a sweep's domain so curves meet the
   * sweep exactly.
   */
  export type INode =
    | IAutoMovieSurfaceNetworkFreeNode
    | IAutoMovieSurfaceNetworkSweepNode;

  /**
   * A curve from one node to another through optional points: the centripetal
   * Catmull-Rom spline through them all, sampled by chord-length share. At a
   * node on a sweep the curve leaves or arrives in the sweep's tangent plane:
   * its end direction is the spline's own less the part along the sweep's
   * normal, so its generating endpoint tangent lies in that plane. Cell
   * averaging and subdivision remain separate; this is not a final-skin normal
   * guarantee.
   *
   * Its `type` says how a bridge may meet it: `free` when no bridge loop runs
   * along it, `across` for loops of the `across` rule and `along` for loops of
   * every other rule.
   */
  export type ICurve = ICurveFree | ICurveAcross | ICurveAlong;

  /** A curve that no bridge loop runs along. */
  export interface ICurveFree extends ICurveBase {
    /** Discriminator. */
    type: "free";
  }

  /** A curve of bridge loops whose tangent rule is `across`. */
  export interface ICurveAcross extends ICurveBase {
    /** Discriminator. */
    type: "across";

    /**
     * Normal of the surface the bridges make along the curve, of any length but
     * zero: a bridge leaves the curve along this normal crossed with the loop's
     * direction, so
     * opposite loop directions supply opposite cross-boundary input tangents.
     * This constrains the generating rows rather than certifying the final
     * subdivision normals. The normal holds at the curve's middle; toward an
     * end node on a sweep it turns linearly to that sweep's own normal there,
     * which supplies a continuous normal-hint field where the interpolated
     * vector is nonzero.
     */
    normal: IAutoMovieVector3;
  }

  /** A curve of bridge loops whose tangent rule is not `across`. */
  export interface ICurveAlong extends ICurveBase {
    /** Discriminator. */
    type: "along";

    /**
     * Direction a bridge leaves or enters the curve along, of any length but
     * zero.
     */
    direction: IAutoMovieVector3;
  }

  /** What every curve states. */
  export interface ICurveBase {
    /** Start node. */
    from: string;

    /** End node, different from the start. */
    to: string;

    /**
     * Points between, metres, in order; with none the curve is the straight
     * segment between the nodes.
     */
    through: IAutoMovieVector3[];

    /** Segments by tier, positive integers. */
    segments: IAutoMovieSurfaceNetwork.ICounts;

    /**
     * Optional sharpness of edges lying along this curve, from 0 to 10 or
     * `Infinity` (decaying by 1 per refinement level, 10 or `Infinity`
     * permanently sharp); omitted means smooth. It propagates to the
     * subdivision creases of the compiled cage.
     */
    sharpness?: number;
  }

  /** A patch side or loop piece: a line of a sweep's domain or a network curve. */
  export type IEdge =
    | IAutoMovieSurfaceNetworkSweepEdge
    | IAutoMovieSurfaceNetworkCurveEdge;

  /** A point of a sweep's domain. */
  export interface IDomainPoint {
    /** Along the spine. */
    u: number;

    /** Around it. */
    v: number;
  }

  /** One patch. */
  export type IPatch =
    | IAutoMovieSurfaceNetworkSweepPatch
    | IAutoMovieSurfaceNetworkCoonsPatch
    | IAutoMovieSurfaceNetworkBridgePatch
    | IAutoMovieSurfaceNetworkTransitionPatch;

  /** Semantic name shared by the patch variants for region masks. */
  export interface IPatchTag {
    /**
     * Optional semantic region name, such as `rim` or `base`, reported with
     * the patch's cage face indices.
     */
    semanticTag?: string;
  }

  /** Increasing start and end of a patch's parameter range. */
  export interface IParameterRange {
    /** Range start. */
    start: number;

    /** Range end, greater than `start`. */
    end: number;
  }

  /** A closed loop of edges and the direction a bridge travels at it. */
  export interface ILoop {
    /**
     * Edges in order, each starting where the previous ends, the last ending
     * where the first starts. Their points must already belong to sweep or
     * Coons patches.
     */
    edges: IAutoMovieSurfaceNetwork.IEdge[];

    /**
     * Direction of travel at the loop: `normal` and `inward` along or against a
     * sweep's outward normal, `forward` and `backward` along or against its
     * spine (`+u` or `-u`), and `across` within the sweep's tangent plane
     * perpendicular to the loop, `N x L` for the outward normal `N` and the
     * loop's direction `L` at the point, which points into the region the loop
     * encloses when the loop runs counterclockwise about `N`. `across` places
     * each generating row's endpoint tangent in the supplied plane, while
     * `normal` supplies its perpendicular. Final joined-skin normals and
     * curvature require separate evaluation. A curve edge of an `across` loop
     * names an `across` curve, whose `normal` is `N`; under every other rule it
     * names an `along` curve and takes its `direction`.
     */
    tangent: "normal" | "inward" | "forward" | "backward" | "across";
  }

  /**
   * A closed loop of edges reported by name, such as the opening a neighbour
   * joins.
   */
  export interface IRing {
    /** Name unique among the rings. */
    name: string;

    /** Edges in order, closed, whose points belong to patches. */
    edges: IAutoMovieSurfaceNetwork.IEdge[];

    /**
     * What the loop is held to: stated control positions or a stated limit
     * perimeter. Omitted, its vertices are fitted like any other.
     */
    hold?: IRingPositions | IRingPerimeter;

    /**
     * Optional sharpness of the cage edges round this loop, from 0 to 10 or
     * `Infinity` (decaying by 1 per refinement level, 10 or `Infinity`
     * permanently sharp); omitted means smooth. It propagates to
     * subdivision creases.
     */
    sharpness?: number;

    /**
     * Optional semantic name published with this loop, such as `rim.outer`. The
     * compiled cage reports the loop's vertex indices under this name and the
     * subdivision table propagates them to the refined topology.
     */
    semanticTag?: string;
  }

  /** A loop pinned to control positions, which are kept and not fitted. */
  export interface IRingPositions {
    /** Discriminator. */
    type: "positions";

    /** The positions of the loop's vertices, in loop order, metres. */
    positions: IAutoMovieVector3[];
  }

  /**
   * A loop held to a limit perimeter at rest, such as a measured girth.
   *
   * The loop must run once round one sweep at one `u`, through vertices of
   * valence four whose loop neighbours lie opposite, beside rows of such
   * vertices, so the limit along it is a uniform cubic B-spline. The sweep's
   * points are scaled radially by a factor along `u`, the
   * shape-preserving cubic through 1 at the sweep's other rings at one
   * `u` and, at each such loop, the factor solved so the fitted cage's limit
   * perimeter there matches, holding its end values beyond the outermost knots;
   * the factor is solved at rest for each tier and retained, without re-solving
   * the perimeter in every pose.
   */
  export interface IRingPerimeter {
    /** Discriminator. */
    type: "perimeter";

    /**
     * The limit perimeter, metres.
     *
     * @exclusiveMinimum 0
     */
    perimeter: number;
  }

  /**
   * A patch's texture rectangle, with each axis naming its texture values at
   * local coordinates zero and one. The endpoints may run in either direction.
   */
  export interface IUvRect {
    /** Texture `u` mapped at local coordinate `s` 0 and 1. */
    s: IAutoMovieSurfaceNetwork.IUvAxisMapping;

    /** Texture `v` mapped at local coordinate `t` 0 and 1. */
    t: IAutoMovieSurfaceNetwork.IUvAxisMapping;
  }

  /** Directed texture values at local axis coordinates zero and one. */
  export interface IUvAxisMapping {
    /** Texture value at local coordinate zero. */
    atZero: number;

    /** Texture value at local coordinate one. */
    atOne: number;
  }
}
