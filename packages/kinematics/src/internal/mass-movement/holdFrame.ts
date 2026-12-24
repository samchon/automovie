import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IHeldFrame } from "./IHeldFrame";
import { refuseMass } from "./refuseMass";

/**
 * Tell in which link a frame is rigid, and where it is there.
 *
 * It needs no pose. A frame that is placed in another one by a fixed transform is read
 * with its link at the origin of the world, so the answer is its place in the link.
 */
export function holdFrame(
  producer: string,
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieStagingResult<IHeldFrame> {
  let base: IAutoMovieResolvedFrame = frame;
  while (base.type === "derived" && base.rule.type === "offset") base = base.of[0]!;
  if (base.type !== "fixed")
    return refuseMass(producer, "unsupported", null, "A frame that is rigid in one link or in the world", `A frame is found by the rule \`${base.type === "loose" ? base.type : base.rule.type}\` at each second, and the root of a body can hang only on a link.`, "Name a site, or a frame at a fixed place beside one.");
  const { body, link, site, transform } = base;
  if (frame === base) return { success: true, value: { body, link, site, place: transform, at: transform } };

  const still: Float64Array = new Float64Array(7 * (link + 1)).fill(NaN);
  if (link >= 0) still.set([0, 0, 0, 0, 0, 0, 1], 7 * link);
  const sweep: AutoMovieKinematicsTreeSweep.ISweep = { frames: still, velocities: null, derivatives: null, mass: null };
  const placed: IAutoMovieStagingResult<readonly AutoMovieKinematicsFrameReading.IPlaced[]> = AutoMovieKinematicsFrameReading.place({
    bodies: staging.bodies, relations: [], loose: [], frames: [frame], bases: null, kept: [],
    links: staging.bodies.map((_, index) => (index === body ? sweep : null)),
  });
  if (!placed.success) return placed;
  const at: IAutoMovieRigidTransform = placed.value[0]!.at;
  return { success: true, value: { body, link, site, place: site < 0 ? at : transform, at } };
}
