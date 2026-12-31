import type { IDogBodyMeasures } from "./IDogBodyMeasures";

/**
 * The mean measures of each Siberian Husky cohort, stated in metres. The table's
 * standard deviations are not taken as independent trait bands.
 *
 * @reference [Huson, Srikanth and Ellis 2025, Genes 16:1355](https://doi.org/10.3390/genes16111355):
 *   Table 1 mean body measures of pet, show and sled Siberian Huskies.
 */
export const DOG_BODY_MEASURES = {
  pet: {
    eyes: 0.0445,
    snout: 0.0945,
    ear: 0.0879,
    chestWidth: 0.1394,
    neck: 0.3599,
    girth: 0.6723,
    withers: 0.5692,
    tailBase: 0.5532,
    body: 0.6185,
    tail: 0.3571,
    foreCircumference: 0.0991,
  },
  show: {
    eyes: 0.0442,
    snout: 0.0919,
    ear: 0.0843,
    chestWidth: 0.1229,
    neck: 0.3741,
    girth: 0.6256,
    withers: 0.5685,
    tailBase: 0.5403,
    body: 0.5469,
    tail: 0.3584,
    foreCircumference: 0.1024,
  },
  sled: {
    eyes: 0.0411,
    snout: 0.0942,
    ear: 0.0838,
    chestWidth: 0.1265,
    neck: 0.3642,
    girth: 0.6485,
    withers: 0.6022,
    tailBase: 0.5837,
    body: 0.5768,
    tail: 0.3442,
    foreCircumference: 0.1013,
  },
} satisfies Readonly<Record<string, Readonly<IDogBodyMeasures>>>;
