import type {
  IAutoMovieResolvedBones,
  IAutoMovieRetargetSiteContact,
} from "@automovie/interface";

import type { IContactAim } from "./IContactAim";
import type { IContactClip } from "./IContactClip";

/** A contact's misses over the frames added so far. */
export interface IContactTally extends Pick<
  IAutoMovieRetargetSiteContact.IReport,
  "slip" | "gap" | "turned" | "penetration" | "time"
> {
  /** Adds one frame, in time order. */
  add: (
    clip: IContactClip,
    aim: IContactAim,
    bones: IAutoMovieResolvedBones,
  ) => void;

  /** Whether the frames so far break the contact's budget. */
  misses: () => boolean;
}
