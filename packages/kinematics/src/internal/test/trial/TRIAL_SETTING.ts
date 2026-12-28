import { trialSetting as build } from "@automovie/config/test-inputs";
import type { IAutoMovieStaging } from "@automovie/interface";

/** What all stagings of the trial share. No pair of bodies keeps a distance. */
export const TRIAL_SETTING: Pick<IAutoMovieStaging, "type" | "location" | "tolerance" | "gravity" | "clearance"> = build();
