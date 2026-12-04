import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Clip a parametric segment or ray to an axis-aligned box by the slab method
 * (Kay and Kajiya 1986) and return its admitted `[entry, exit]` parameters.
 *
 * Only the listed axes are clipped, so world placement can test the XZ plan
 * while camera and effect queries test all three axes. The parameter starts
 * at zero and is capped by `policy.limit`: one for an endpoint segment, the
 * maximum distance for a ray. An axis whose step is parallel by the caller's
 * tolerance admits the segment only when its start lies in that slab.
 *
 * Camera clearance, effect geometry and world placement kept distinct
 * parallel tolerances and touch rules before they shared this core; the
 * policy states them instead of reconciling them. Nonfinite parameters keep
 * the comparisons' IEEE results, as each former loop did.
 */
export function clipAxisAlignedInterval<Axis extends keyof IAutoMovieVector3>(
  axes: readonly Axis[],
  origin: Readonly<Record<Axis, number>>,
  endOrDirection: Readonly<Record<Axis, number>>,
  bounds: IAxisAlignedBounds<Axis>,
  policy: IAxisAlignedClipPolicy,
): [number, number] | null {
  let entry: number = 0;
  let exit: number = policy.limit;
  for (const axis of axes) {
    const start: number = origin[axis];
    const component: number =
      policy.vector === "endpoint"
        ? endOrDirection[axis] - start
        : endOrDirection[axis];
    const low: number =
      policy.padding === undefined
        ? bounds.min[axis]
        : bounds.min[axis] - policy.padding;
    const high: number =
      policy.padding === undefined
        ? bounds.max[axis]
        : bounds.max[axis] + policy.padding;
    const magnitude: number = Math.abs(component);
    if (
      magnitude < policy.parallelTolerance ||
      (policy.parallelEquality && magnitude === policy.parallelTolerance)
    ) {
      if (start < low || start > high) return null;
      continue;
    }
    const first: number = (low - start) / component;
    const second: number = (high - start) / component;
    entry = Math.max(entry, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
    if (entry > exit || (!policy.acceptsTouch && entry === exit)) return null;
  }
  return [entry, exit];
}

/*
 * Inclusive box corners on the clipped axes.
 */
interface IAxisAlignedBounds<Axis extends keyof IAutoMovieVector3> {
  min: Readonly<Record<Axis, number>>;
  max: Readonly<Record<Axis, number>>;
}

/*
 * One consumer's slab policy.
 */
interface IAxisAlignedClipPolicy {
  /*
   * Whether the second point is the segment's end or the ray's direction.
   */
  vector: "endpoint" | "direction";

  /*
   * Largest admitted parameter.
   */
  limit: number;

  /*
   * Outward margin added to both box faces on every clipped axis.
   */
  padding?: number;

  /*
   * Step magnitude below which an axis counts as parallel.
   */
  parallelTolerance: number;

  /*
   * Whether a step exactly equal to the tolerance is also parallel.
   */
  parallelEquality: boolean;

  /*
   * Whether a zero-length interval (a touch) is admitted; otherwise only a
   * positive-length overlap is.
   */
  acceptsTouch: boolean;
}
