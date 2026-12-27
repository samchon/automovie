import type {
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Bound the separation of two sites by the translations along their common chain.
 *
 * Turns preserve length. A vector's absolute components sum to at least its
 * length, so this proof uses neither a pose nor the rounding of rotated frames.
 * Return infinity when a slide can add another translation.
 */
export function boundTranslations(
  rig: IAutoMovieResolvedRig,
  from: IAutoMovieResolvedRig.IFixed,
  to: IAutoMovieResolvedRig.IFixed,
): number {
  let bound = 0;
  const add = (component: number): void => {
    const size = Math.abs(component);
    const sum = bound + size;
    // Subtracting the larger addend recovers how much of the smaller one
    // was counted. Round outward only where part of it was lost.
    bound = sum - Math.max(bound, size) < Math.min(bound, size)
      ? sum + Math.max(Number.MIN_VALUE, sum * Number.EPSILON)
      : sum;
  };
  const include = ({ x, y, z }: IAutoMovieVector3): void => {
    add(x);
    add(y);
    add(z);
  };
  include(from.transform.position);
  include(to.transform.position);
  let a = from.link;
  let b = to.link;
  // Parents precede their children. The later link cannot carry the earlier one.
  while (a !== b) {
    const { parent, joint, first, count } = rig.links[Math.max(a, b)]!;
    for (let axis = first; axis < first + count; ++axis)
      if (rig.coordinates[axis]!.motion === "slide") return Infinity;
    include(rig.rig.joints![joint]!.frame.position);
    if (a > b) a = parent;
    else b = parent;
  }
  return bound;
}
