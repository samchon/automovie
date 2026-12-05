import type { IAutoMovieHumanSternalNotch, IAutoMovieHumanTrunkFeatureFrame } from "@automovie/interface";
import { HUMAN_STERNAL_NOTCH_CLEARANCE } from "./HUMAN_STERNAL_NOTCH_CLEARANCE";
import { HUMAN_STERNAL_NOTCH_PROFILE_UPPER } from "../sternal-notch-profile/HUMAN_STERNAL_NOTCH_PROFILE_UPPER";
import { humanTrunkFeatureFrameMidline } from "../../trunk/trunk-feature-frame/humanTrunkFeatureFrameMidline";


/**
 * The notch's frame under a neck ring.
 *
 * @param neck Height of the neck's bottom ring, mm.
 * @param front The front midline's forward place at the notch, as a function of height, mm.
 * @returns The frame.
 */
export function humanSternalNotchFrame(
  neck: number,
  front: IAutoMovieHumanSternalNotch.FrameFront,
): IAutoMovieHumanTrunkFeatureFrame.IFrame {
  const y: number =
    neck - HUMAN_STERNAL_NOTCH_CLEARANCE - HUMAN_STERNAL_NOTCH_PROFILE_UPPER;

  return humanTrunkFeatureFrameMidline(y, front(y), "front");
}
