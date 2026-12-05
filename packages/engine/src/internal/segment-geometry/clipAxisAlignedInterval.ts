import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Clip a segment or ray to an axis-aligned box; null when it misses.
 *
 * Returns the admitted `[entry, exit]` parameters by the slab method (Kay and
 * Kajiya 1986). Only the listed axes are clipped, so placement can test the XZ
 * plan. The parameter starts at zero and is capped by `policy.limit`. An axis
 * whose step is parallel by the policy's tolerance admits the segment only
 * when its start lies in that slab. Nonfinite parameters keep the IEEE
 * comparison results.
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

/** Inclusive box corners on the clipped axes. */
interface IAxisAlignedBounds<Axis extends keyof IAutoMovieVector3> {
  min: Readonly<Record<Axis, number>>;
  max: Readonly<Record<Axis, number>>;
}

/** One consumer's slab policy. */
interface IAxisAlignedClipPolicy {
  /** Whether the second point is the segment's end or the ray's direction. */
  vector: "endpoint" | "direction";

  /** Largest admitted parameter: one for a segment, the reach for a ray. */
  limit: number;

  /** Outward margin added to both box faces on every clipped axis. */
  padding?: number;

  /** Step magnitude below which an axis counts as parallel. */
  parallelTolerance: number;

  /** Whether a step exactly equal to the tolerance is also parallel. */
  parallelEquality: boolean;

  /** Whether a zero-length touch is admitted, not only a positive overlap. */
  acceptsTouch: boolean;
}
