import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/** The readable name of each racket kind. */
export const RACKET_NAMES: Readonly<Record<AutoMovieArchetypeRacket.Kind, string>> =
  {
    tennis: "tennis racket",
    badminton: "badminton racket",
    squash: "squash racket",
    tableTennis: "table tennis bat",
    padel: "padel racket",
  };
