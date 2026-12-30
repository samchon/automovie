import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStaging,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IHeldFrame } from "./IHeldFrame";

/**
 * Tell in which link a frame is rigid, and where it is there.
 *
 * It needs no pose. A frame that is placed in another one by a fixed transform is read
 * with its link at the origin of the world, so the answer is its place in the link.
 *
 * @param base The frame below all fixed transforms of it.
 */
export function holdFrame(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
  base: IAutoMovieResolvedFrameFixed,
): IAutoMovieStagingResult<IHeldFrame> {
  const { body, link, site, transform } = base;
  // A fixed frame may already include an offset. Its site still covers the original surface.
  const on: IAutoMovieRigSite.IOwner | undefined = site < 0
    ? undefined
    : staging.bodies[body]!.rig.rig.sites?.[site]?.on;
  const place: IAutoMovieRigidTransform | undefined = on?.type === "link"
    ? on.frame
    : undefined;
  if (frame === base)
    return { success: true, value: { body, link, site, place: place ?? transform, at: transform } };

  const still: Float64Array = new Float64Array(7 * (link + 1)).fill(NaN);
  if (link >= 0) still.set([0, 0, 0, 0, 0, 0, 1], 7 * link);
  const sweep: AutoMovieKinematicsTreeSweep.ISweep = {
    frames: still,
    velocities: null,
    derivatives: null,
    mass: null,
  };
  const links: (AutoMovieKinematicsTreeSweep.ISweep | null)[] = [];
  if (body >= 0) links[body] = sweep;
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = AutoMovieKinematicsFrameReading.place(
    {
      bodies: staging.bodies,
      relations: [],
      loose: [],
      frames: [frame],
      bases: null,
      kept: [],
      tolerance: staging.staging.tolerance.distance,
      links,
    },
  );
  if (!placed.success) return placed;
  const at: IAutoMovieRigidTransform = placed.value[0]!.at;
  return {
    success: true,
    value: { body, link, site, place: place ?? at, at },
    ...(placed.warnings && { warnings: placed.warnings }),
  };
}
