import type { IAutoMovieModelProducts } from "@automovie/interface";

/** Products provided directly from a person or registered skin. The dressing provider combines the resulting wearer surfaces with garments, measurements and fitting requests. */
export const HUMAN_PRODUCTS: readonly (keyof IAutoMovieModelProducts)[] = [
  "scene",
  "anthropometry",
  "tailorMeasurements",
  "bodySections",
  "measure",
  "bodyMeasure",
  "skeleton",
  "polygon",
  "humanoid",
  "site",
  "polygonBind",
  "polygonModules",
  "skin",
  "skinPreparation",
  "wearer",
  "wearerSkin",
  "section",
  "appearance",
  "rig",
];
