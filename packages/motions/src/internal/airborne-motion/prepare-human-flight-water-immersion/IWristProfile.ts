import type { IAutoMovieResolvedBones } from "@automovie/interface";

/** A hands-first immersion: the wrist markers and their height. */
export interface IWristProfile {
  lead: "wrist";
  markers: IAutoMovieResolvedBones;
  wristHeight: number;
}
