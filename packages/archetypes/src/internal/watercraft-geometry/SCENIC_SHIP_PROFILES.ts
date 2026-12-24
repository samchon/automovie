import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import type { IScenicShipProfile } from "./IScenicShipProfile";

/**
 * Authored length, beam, draft, freeboard, metres, and mass, kilograms, of
 * fictional ships by kind.
 *
 * `source` names the vessel whose silhouette each one follows.
 */
export const SCENIC_SHIP_PROFILES: Readonly<
  Record<AutoMovieArchetypeScenicShip.Kind, IScenicShipProfile>
> = {
  oared: {
    dimensions: [20, 4.4, 0.8, 0.65, 8000],
    stern: 0.14,
    source:
      "Single-bank hull and station silhouette from the Viking Ship Museum's Skuldelev 5 reconstruction, https://www.vikingeskibsmuseet.dk/en/professions/the-boat-collection/helge-ask/",
  },
  squareSail: {
    dimensions: [44, 9, 2.4, 2.5, 200000],
    stern: 0.58,
    source:
      "Three-mast silhouette, weather-deck gangway and stern helm from Royal Museums Greenwich's Cutty Sark guide, https://www.rmg.co.uk/sites/default/files/import/Cutty_Sark_Teachers_Guide_2016.pdf",
  },
  wheelhouse: {
    dimensions: [19, 5.4, 1.1, 1.0, 24000],
    stern: 0.9,
    source:
      "Transom, wheelhouse and aft deck from National Historic Ships UK's surviving Arun-class lifeboat, https://www.nationalhistoricships.org.uk/register/3793/sir-william-arnold",
  },
};
