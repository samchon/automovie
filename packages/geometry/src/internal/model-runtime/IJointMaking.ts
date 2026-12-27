import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { IMadeJoint } from "./IMadeJoint";
import type { IModelInput } from "./IModelInput";
import type { ModelIssues } from "./ModelIssues";
import type { placeModel } from "./placeModel";

/** What the declarations that make joints read and write. */
export interface IJointMaking {
  readonly input: IModelInput;
  readonly layout: ReturnType<typeof placeModel>;
  readonly issues: ModelIssues;

  /** The joint that carries each part or piece. */
  readonly owners: Map<string, string>;

  /** The joint that carries each joint or site that stands on no part of its own. */
  readonly riders: Map<string, string>;

  /** Take the joints, or tell that one of their names is taken and take none. */
  readonly add: (
    joints: readonly IMadeJoint[],
    path: IMadeJoint["path"],
  ) => boolean;

  /** The joint that carries the place of an anchor at rest. */
  readonly carrier: (at: IAutoMovieModelAnchor | undefined) => string | null;
}
