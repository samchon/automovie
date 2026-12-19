import type { AutoMovieArchetypeStationery } from "../../models/props/equipment/AutoMovieArchetypeStationery";

/** Mapping from saved `paper` to `sheet` and saved `map` to `foldedMap`. */
export const STATIONERY_PRODUCER_VARIANTS: Readonly<AutoMovieArchetypeStationery.IProducerVariants> =
  {
    paper: "sheet",
    map: "foldedMap",
  };
