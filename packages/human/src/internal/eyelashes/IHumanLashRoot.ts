/**
 * One lash bound to the material of its lid margin.
 *
 * The root lies on the ciliary edge `[edge[1], edge[2]]` at `weight` from
 * its first corner. Posed, the frame at the root takes the margin tangent
 * `t`, interpolated from the edge's two vertex tangents (each the chord of
 * the ciliary line across that vertex, `edge[0]` to `edge[2]` and `edge[1]`
 * to `edge[3]`) and turned towards the lateral canthus; the outward axis
 * `f`, the component normal to `t` of the chord from the posterior edge's
 * point at `posteriorWeight` along `[posterior[0], posterior[1]]` to the
 * root; and `a = away * t x f`, pointing out of the fissure. The shaft
 * leaves the root in the plane of `cos(fan) f + sin(fan) t` and `a`, at
 * `lift` from the first towards `a`, and turns by `curl` towards `a`.
 */
export interface IHumanLashRoot {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid. */
  row: "upper" | "lower";

  /** Index in the row, medial to lateral. */
  order: number;

  /** Rest arc length from the medial canthus, metres. */
  arc: number;

  /** Ciliary vertices before, at the start of, at the end of and after the edge. */
  edge: readonly [number, number, number, number];

  /** Position along the edge, from 0 at `edge[1]` to 1 at `edge[2]`. */
  weight: number;

  /** The third corner of the margin strip's triangle on the edge. */
  shelf: number;

  /**
   * The posterior edge segment opposite the root, or with `wall` a segment of
   * the pocket's wall past the root.
   */
  posterior: readonly [number, number];

  /**
   * Whether the frame comes from the pocket's wall, on a lid without a margin
   * strip. The margin meets that wall at a right angle, so `a` is the
   * component normal to `t` of the chord from the root to the point on
   * `posterior`, and `f = away * a x t`.
   */
  wall?: boolean;

  /**
   * The segment of the lid's skin on which the shaft stands, when that is not
   * the ciliary edge: the lid's front edge, on a lid without a margin strip.
   */
  front?: readonly [number, number];

  /** Position along `front`, from 0 at its first vertex. */
  frontWeight?: number;

  /** Position along `posterior`, from 0 at its first vertex. */
  posteriorWeight: number;

  /** Sign giving `a` from `t x f`, or `f` from `a x t` with `wall`. */
  away: 1 | -1;

  /**
   * Shaft length along its centreline, metres.
   *
   * @exclusiveMinimum 0
   */
  length: number;

  /** Angle of the root direction from the margin plane towards `a`. */
  lift: number;

  /** Turn of the shaft from root to tip, towards `a`. */
  curl: number;

  /** Turn of the shaft plane towards the lateral canthus. */
  fan: number;

  /**
   * Radius at the root, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;
}
