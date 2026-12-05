import type { IAutoMovieHumanBackProfile } from "@automovie/interface";

/**
 * The thoracic and lumbar columns' lengths, mm: Gray 1918's 28 cm and
 * 18 cm of a 71 cm male column; only their ratio is read.
 */
export const HUMAN_BACK_PROFILE_COLUMN: IAutoMovieHumanBackProfile.IColumn = {
  thoracic: 280,
  lumbar: 180,
};
