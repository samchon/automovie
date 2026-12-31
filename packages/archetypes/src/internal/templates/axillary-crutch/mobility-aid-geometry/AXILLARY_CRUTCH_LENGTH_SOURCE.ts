import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The adult and tall-adult lengths of a maker's aluminium axillary crutch, read
 * at retailers.
 */
export const AXILLARY_CRUTCH_LENGTH_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Carewell, Drive Medical aluminium crutches (10400-1)",
      address: "https://carewell.com/product/drive-aluminum-crutch-underarm-pad-handgrip",
    },
    {
      type: "web",
      title: "Vitality Medical, adjustable aluminium crutches",
      address: "https://www.vitalitymedical.com/adjustable-aluminum-crutches-knock-down.html",
    },
  ],
  reads: "adult 45 to 53 in, tall adult 53 to 61 in, adjustable",
};
