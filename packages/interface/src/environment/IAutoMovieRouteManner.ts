/**
 * Support media and body travel capabilities governing which route links a body
 * may traverse without encoding subject or action kinds in the engine.
 */
export namespace IAutoMovieRouteManner {
  /** Physical support carried along one route section. */
  export type Support = "floor" | "holds" | "fluid" | "carrier" | "none";

  /** Reference to a public contact site on a placed part carrying a link hold. */
  export interface ISiteRef {
    /** Occurrence path of the placed part carrying the site. */
    readonly thing: readonly [string, ...string[]];

    /** Public site identifier on that part. */
    readonly site: string;

    /**
     * Zero-based index in the directed section's `points` that this site replaces.
     * Omit for a complete ordered list of sites.
     *
     * @type uint32
     */
    readonly point?: number;
  }

  /** One manner of travel available to a routed body with its physical limits. */
  export interface IManner {
    /** Caller-chosen label returned on each route piece using this manner. */
    readonly id: string;

    /** Support class this manner traverses. */
    readonly support: Support;

    /**
     * Least clear vertical headroom required in metres. Absent, uses the body's
     * own solid height.
     *
     * @minimum 0
     */
    readonly minHeadroom?: number;

    /**
     * Greatest reach distance between consecutive holds in metres (used when
     * {@link support} is `"holds"`).
     *
     * @exclusiveMinimum 0
     */
    readonly maxHoldReach?: number;

    /**
     * Longest continuous distance without floor support in metres.
     *
     * @minimum 0
     */
    readonly maxUnsupportedSpan?: number;

    /**
     * Greatest fluid depth tolerated in metres (used when {@link support} is
     * `"fluid"`).
     *
     * @minimum 0
     */
    readonly maxDepth?: number;
  }
}
