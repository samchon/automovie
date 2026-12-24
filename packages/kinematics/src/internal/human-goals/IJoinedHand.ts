import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IPartnerHold } from "./IPartnerHold";

/** One of two joined hands: its touches in the order they close, and what the rig measures of it. */
export interface IJoinedHand {
  readonly holds: readonly IPartnerHold[];
  /** The joined surface in the hand. */
  readonly surface: Frame;
  readonly fit: NonNullable<ReturnType<typeof prepareLimbFit>>;
}
