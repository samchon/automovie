import type { IAutoMovieSkinRollHelper } from "@automovie/interface";

import type { IGltfJoint } from "./IGltfJoint";

/** A placement's joint and rigid-part addresses. */
export interface IGltfRig {
  /** What precedes the name of everything below this placement. */
  readonly scope: string;
  /** Joint frames including skeleton-wide helpers. */
  readonly bones: Map<string, IGltfJoint>;
  /** Rigid joint nodes retained even for omitted geometry. */
  readonly parts: Map<string, number>;
  /** Add a skin-local roll joint under the resolved source parent. */
  readonly roll: (
    helper: IAutoMovieSkinRollHelper,
    owner: readonly string[],
  ) => IGltfJoint | undefined;
}
