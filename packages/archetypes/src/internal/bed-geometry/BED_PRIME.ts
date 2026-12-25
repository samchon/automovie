import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The stretcher read.
 */
export const BED_PRIME: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Stryker Prime Series stretcher spec sheet (M0000015589 REV AA)",
      address: "https://www.stryker.com/content/dam/stryker/acute-care/products/primeseries/resources/Prime%20Series%20Spec%20Sheet%20Mkt%20Lit-369.pdf",
      reads: "height range 20.75 to 34 in (52.7 to 86.4 cm) on the 1105 and 1115, patient surface 26 x 75.25 in, 85 in long, 26 in wide with the siderails down",
    },
    {
      type: "web",
      title: "Stryker ComfortGel SE mattress spec sheet",
      address: "https://stryker.com/content/dam/stryker/acute-care/products/comfortgelse/resources/ComfortGel%20SE%20Spec%20Sheet.pdf",
      reads: "5.5 in (14 cm) thick",
    },
  ],
};
