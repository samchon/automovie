import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";

/**
 * The head's height from the sole to the crown, metres, by kind: estimates
 * under the rules' 2.8 in for a wood.
 */
export const GOLF_CLUB_HEAD_HEIGHT: Readonly<
  Record<AutoMovieArchetypeGolfClub.Kind, number>
> = {
  driver: 0.06,
  iron: 0.05,
  putter: 0.03,
};
