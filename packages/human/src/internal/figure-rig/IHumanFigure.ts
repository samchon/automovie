import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IHumanJointStrengthPerson } from "../joint/read-human-joint-strength/IHumanJointStrengthPerson";
import type { humanSegmentGeometry } from "../model/humanSegmentGeometry";

/** What the rig of one person is made of. */
export interface IHumanFigure {
  /** Centres and tips of the joints in the T-pose, metres. */
  readonly joints: IAutoMovieModelProducts.IHumanoid["joints"];

  /** Each rigid part with its place in the tree and its solids, parents first. */
  readonly solids: Extract<ReturnType<typeof humanSegmentGeometry>, { success: true }>["value"];

  /** The same parts with their masses, or `null` where nobody weighed the person. */
  readonly segments: IAutoMovieModelProducts.IHumanSegments["segments"] | null;

  /** Whose strength is read, or `null` where sex, stature or mass is unknown. */
  readonly person: IHumanJointStrengthPerson | null;
}
