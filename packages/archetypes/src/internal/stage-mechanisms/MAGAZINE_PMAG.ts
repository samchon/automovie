import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The rifle magazine's maker and a retailer's table, read.
 */
export const MAGAZINE_PMAG: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Magpul PMAG 30 AR/M4 GEN M3, 7.5 in long and 5 oz",
      address: "https://magpul.com/firearm-accessories/pmag-30-ar-m4-gen-m3.html",
    },
    {
      type: "web",
      title: "T.REX Arms' table, 7.5 by 2.6 by 0.87 in, 146 g unloaded and 503 g loaded",
      address: "https://www.trex-arms.com/store/magpul-ar-m4-pmag-336599",
    },
  ],
};
