import type { IAutoMovieStagingMeetingClear } from "./IAutoMovieStagingMeetingClear";
import type { IAutoMovieStagingMeetingPass } from "./IAutoMovieStagingMeetingPass";
import type { IAutoMovieStagingMeetingSolid } from "./IAutoMovieStagingMeetingSolid";

/** What happens where two groups of solids meet. */
export type IAutoMovieStagingMeetingLaw =
  | IAutoMovieStagingMeetingClear
  | IAutoMovieStagingMeetingSolid
  | IAutoMovieStagingMeetingPass;
