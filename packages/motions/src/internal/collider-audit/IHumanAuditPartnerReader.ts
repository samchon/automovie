import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import type { EnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/EnteringFrame";
import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";

/**
 * One audited person's prepared readers, and what the partner placement keeps
 * of them at each sample.
 */
export interface IHumanAuditPartnerReader {
  /** The entering frame of a placement. */
  frame: EnteringFrame;

  /** The colliders placed on a pose. */
  place: ReturnType<typeof prepareHumanColliderPlacement>;

  /** The person's bones at a time, seconds. */
  bones: (t: number) => IAutoMovieResolvedBones;

  /** Each segment's travel over consecutive placements. */
  travel: (
    frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
  ) => Float64Array[];

  /** Each tangle part's bounding radius, metres. */
  radii: readonly number[];

  /** The placed frame at each sample where the person meets another. */
  frames: (IEnteringFrame | undefined)[];

  /** Each segment's travel up to each sample. */
  travelled: Float64Array[];
}
