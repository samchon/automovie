import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Two whole spears, read in museum records: later pieces than the Viking Age
 * spears whose lengths the spear's bands take.
 */
export const POLEARM_SPEAR_MASS_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Metropolitan Museum 29.156.36, boar spear, French 1576",
      address: "https://collectionapi.metmuseum.org/public/collection/v1/objects/34315",
      reads: "1814.4 g",
    },
    {
      type: "web",
      title: "Metropolitan Museum 14.25.394, spear, Western European 15th century",
      address: "https://collectionapi.metmuseum.org/public/collection/v1/objects/26796",
      reads: "2579.8 g",
    },
  ],
  reads: "both later than the Viking Age spears the lengths come from",
};
