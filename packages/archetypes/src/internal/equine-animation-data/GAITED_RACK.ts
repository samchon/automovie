import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { gaitEquineGaitedProfile } from "./gaitEquineGaitedProfile";
import { rowEquineGaitedProfile } from "./rowEquineGaitedProfile";

/**
 * Rack (racking horse, fast rack): the authors' mean stride 0.53 s, hind duty
 * factor 0.48 and fore-to-hind stance 0.93, at both ends of the fast rack's
 * 3.9 to 7.6 m/s, provisional pairing; lateral advanced placement 0.212
 * (author mean). No four-limb suspension.
 */
export const GAITED_RACK: AutoMovieArchetypeQuadrupedGait.IGait =
  gaitEquineGaitedProfile(0.212, [
    rowEquineGaitedProfile(3.9, 0.53, 0.48, 0.93),
    rowEquineGaitedProfile(7.6, 0.53, 0.48, 0.93),
  ]);
