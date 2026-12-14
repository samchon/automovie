import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { ISockObservedSolid } from "../ISockObservedSolid";
import type { ISockProbe } from "./ISockProbe";

/**
 * Place solids in the passage frame.
 *
 * Each slot the solids read is carried into the frame once, and no other.
 */
export function placeSolids(
  relative: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative>,
  frames: readonly IAutoMovieRigidTransform[],
  probes: readonly ISockProbe[],
  slots: readonly number[],
): ISockObservedSolid[] {
  const placed: IAutoMovieRigidTransform[] = [];
  for (const slot of slots) placed[slot] = relative(frames[slot]!);
  return probes.map((probe): ISockObservedSolid => {
    const pose: IAutoMovieRigidTransform =
      AutoMovieCoreRigidTransform.prepareCompose(placed[probe.slot]!)(probe.local);
    return { pose, bounds: probe.geometry.bounds(pose) };
  });
}
