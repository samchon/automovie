import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Provita's Premium Care infusion stand, read in the maker's catalogue.
 */
export const INFUSION_STAND_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Provita Infusion stands catalogue, Premium Care I-PRE003 / I-PRE013 (p. 16)",
      address: "https://medtehural.ru/images/madcat2_24/provita_Infusion%20Stands.pdf",
      reads: "regulating range 1,430 to 2,260 mm, tube diameter 33.7 / 25 mm, outer tube 1,200 mm, base diameter 630 mm, base leg profile 33.7 mm, castors 75 mm, four hooks, base weight 8.9 kg, total weight 12 kg",
    },
    {
      type: "web",
      title: "the same tubes, range and hooks on Provita's I-PRE013 listing",
      address: "https://www.medicalexpo.com/prod/provita-medical/product-69770-2808357.html",
    },
  ],
};
