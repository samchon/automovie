import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Michelin's folded road map: its folded size read at the maker, its thickness
 * and mass seen only in listings.
 */
export const STATIONERY_MAP_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Michelin regional map, folded 11 x 25 cm",
  address: "https://boutique.laventure.michelin.com/en/product/ouest-france-map-of-calvados-michelin/",
};
