import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionHumanAuditProbes } from "./prepareMotionHumanAuditProbes";

/**
 * Prepare one collider segment as the segment other segments' probes are read
 * in: its shapes, then its placement of one pose.
 *
 * A reading may be handed an array to receive each probe's room: the most, over
 * the shapes, of the shape's bounding-sphere radius less the probe's distance
 * from its centre. A shape lies inside its bounding sphere, so a point's depth
 * in it is no more than its depth in the sphere, and the room bounds the
 * probe's depth from above where it is positive; it is a distance difference,
 * so it moves no faster than the probe and the segment move apart, which is
 * what a conservative-advancement certificate needs.
 * @param shapes The shapes of the segment the probes are read in, in its
 * frame.
 * @returns The reader, at the segment's placement, of how deep each probe of
 * another placed segment lies in it: the probes in that segment's frame, the
 * segment and optional room and depth buffers, giving metres per probe,
 * zero outside. A matching depth buffer is overwritten and returned.
 */
export function prepareMotionHumanAuditDepths(
  shapes: readonly IAutoMoviePhysicalShape[],
): (placed: IAutoMovieMotionHumanColliders.IPlaced) => (
  probes: readonly IAutoMovieVector3[],
  a: IAutoMovieMotionHumanColliders.IPlaced,
  room?: Float64Array,
  into?: Float64Array,
) => Float64Array {
  const prepare: ReturnType<typeof prepareMotionHumanAuditProbes> =
    prepareMotionHumanAuditProbes(shapes);
  return (placed: IAutoMovieMotionHumanColliders.IPlaced) => {
    const read: ReturnType<typeof prepare> = prepare(placed);
    return (
      probes: readonly IAutoMovieVector3[],
      a: IAutoMovieMotionHumanColliders.IPlaced,
      room?: Float64Array,
      into?: Float64Array,
    ): Float64Array => {
      const depths: Float64Array = into?.length === probes.length
        ? into
        : new Float64Array(probes.length);
      read(probes, a, depths, room);
      return depths;
    };
  };
}
