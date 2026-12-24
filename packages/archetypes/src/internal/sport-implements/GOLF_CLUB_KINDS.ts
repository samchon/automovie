import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { kindsOf } from "../authored-measures/kindsOf";

/** Every kind, for a caller that reads one at run time. */
export const GOLF_CLUB_KINDS: readonly AutoMovieArchetypeGolfClub.Kind[] = kindsOf<AutoMovieArchetypeGolfClub.Kind>(
  {
    driver: true,
    iron: true,
    putter: true,
  },
);
