import { AutoMovieGeometryDependency } from "@automovie/geometry";

import type { IMomentState } from "./IMomentState";

/** Join sets whose distance is decided, at the distance that the times have. */
export function joinMoments(
  { set, shift }: IMomentState,
  times: Float64Array,
  links: readonly (readonly [number, number])[],
): IMomentState {
  const groups: readonly number[] = AutoMovieGeometryDependency.group(
    times.length,
    links,
  );
  return {
    set: set.map((owner: number): number => groups[owner]!),
    shift: shift.map((after: number, moment: number): number => {
      const owner: number = set[moment]!;
      const target: number = groups[owner]!;
      return target === owner
        ? after
        : after + (times[owner]! - times[target]!);
    }),
    times,
  };
}
