import { prepareHumanBoneSurfaceFrame } from "../reference-frames/prepareHumanBoneSurfaceFrame";

/** The partner bone and fixed local frame of a receiving site. */
export interface IHumanMeetingLinkSite {
  bone: number;
  place: ReturnType<typeof prepareHumanBoneSurfaceFrame>;
}
