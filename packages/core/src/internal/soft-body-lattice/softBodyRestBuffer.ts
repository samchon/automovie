import type {
  IAutoMovieSoftAnchorPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolveSoftBodyState } from "../soft-body-states/resolveSoftBodyState";
import type { ISoftBodyDomainOrCloth } from "./ISoftBodyDomainOrCloth";

/**
 * Allocate the authored rest coordinates with static anchors and one named
 * state's targets applied.
 */
export function softBodyRestBuffer(
  domain: Pick<ISoftBodyDomainOrCloth, "id" | "rest" | "anchors" | "states">,
  state: string | null,
): Float64Array<ArrayBufferLike> {
  const position: Float64Array<ArrayBuffer> = Float64Array.from(domain.rest);
  const poses: readonly IAutoMovieSoftAnchorPose[] = resolveSoftBodyState(
    domain,
    state,
  );
  for (const anchor of domain.anchors) {
    const moved: IAutoMovieVector3 | undefined = poses
      .filter(
        (pose: IAutoMovieSoftAnchorPose): boolean =>
          pose.anchor === anchor.id,
      )
      .at(-1)?.position;
    const target: IAutoMovieVector3 = moved ??
      anchor.position ?? {
        x: domain.rest[anchor.particle * 3],
        y: domain.rest[anchor.particle * 3 + 1],
        z: domain.rest[anchor.particle * 3 + 2],
      };
    position[anchor.particle * 3] = target.x;
    position[anchor.particle * 3 + 1] = target.y;
    position[anchor.particle * 3 + 2] = target.z;
  }
  return position;
}
