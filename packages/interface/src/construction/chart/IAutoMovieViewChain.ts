import type { AutoMovieVector2Tuple } from "../../geometry/primitive/AutoMovieVector2Tuple";

/** Data and callback contracts shared by the ViewChain operations. */
export namespace IAutoMovieViewChain {
  /**
   * Closed conic profile at one station. Provide at least three chart points in
   * increasing polar phase within one turn, one forward tangent at each point
   * and one dimensionless shoulder in (0, 1) for each following arc.
   */
  export interface IInput {
    /**
     * Local [u, v] points in chart millimetres around the axis origin, ordered
     * by increasing polar phase over less than one turn.
     */
    points: AutoMovieVector2Tuple[];

    /**
     * Nonzero tangent directions in point order, oriented toward the following
     * point. Their positive scale is arbitrary.
     */
    tangents: AutoMovieVector2Tuple[];

    /**
     * Dimensionless shoulder shares in (0, 1), indexed by arc start. The last
     * arc returns to the first point.
     */
    shoulders: number[];
  }

  /**
   * One prepared rational quadratic arc. Start, tangent intersection and end
   * are in chart millimetres. Its weight and unwrapped phase span define the
   * point reader; endpoint curvatures describe its signed bend.
   */
  export interface IArc {
    /** Arc start point in chart millimetres, in the original point array. */
    start: AutoMovieVector2Tuple;

    /**
     * Middle rational control point in chart millimetres, at the two endpoint
     * tangent lines' intersection.
     */
    control: AutoMovieVector2Tuple;

    /**
     * Arc end point in chart millimetres. The closing arc ends at the first
     * input point.
     */
    end: AutoMovieVector2Tuple;

    /** Dimensionless middle weight ρ/(1 − ρ) for the authored shoulder ρ. */
    weight: number;

    /**
     * Start and end polar phases in radians, unwrapped so the end follows the
     * start.
     */
    span: [number, number];

    /**
     * Signed geometric curvatures at start and end, in inverse millimetres.
     * Positive values turn counterclockwise.
     */
    curvature: [number, number];
  }

  /**
   * Curvatures of the incoming and outgoing arcs at their shared point. An
   * exact angular query uses the outgoing arc's derivatives when the curvatures
   * differ.
   */
  export interface IJoin {
    /**
     * Polar angle of the shared point in radians using the chain's unwrapped
     * turn.
     */
    phase: number;

    /** Incoming arc's end curvature in inverse millimetres. */
    before: number;

    /** Outgoing arc's start curvature in inverse millimetres. */
    after: number;
  }

  /**
   * Preparation of the original closed conic chain. The result retains its
   * inputs. On success it contains one arc and join per point. On refusal the
   * arrays are empty and fault records the violated premise.
   */
  export interface ISection {
    /**
     * Original point, tangent and shoulder controls kept by the prepared chain.
     * Preserve them during reads.
     */
    input: IAutoMovieViewChain.IInput;

    /** Prepared arcs in cyclic input point order, or an empty array on refusal. */
    arcs: IAutoMovieViewChain.IArc[];

    /**
     * Curvature pairs in cyclic input point order, or an empty array on
     * refusal.
     */
    joins: IAutoMovieViewChain.IJoin[];

    /** Violated source premise, or null for a successfully prepared chain. */
    fault: string | null;
  }
}
