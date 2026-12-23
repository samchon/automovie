import type { IAutoMovieStagingMeetingClear } from "./IAutoMovieStagingMeetingClear";
import type { IAutoMovieStagingMeetingPass } from "./IAutoMovieStagingMeetingPass";
import type { IAutoMovieStagingMeetingSolid } from "./IAutoMovieStagingMeetingSolid";
import type { IAutoMovieStagingMeetingStick } from "./IAutoMovieStagingMeetingStick";

/** What happens where two groups of solids meet. */
export type IAutoMovieStagingMeetingLaw =
  | IAutoMovieStagingMeetingClear
  | IAutoMovieStagingMeetingSolid
  | IAutoMovieStagingMeetingPass
  | IAutoMovieStagingMeetingStick;
