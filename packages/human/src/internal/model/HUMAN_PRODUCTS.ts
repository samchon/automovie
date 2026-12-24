import type { IAutoMovieModelProducts } from "@automovie/interface";

/** The products that are read from a person, a skin or a dressing itself and not from its drawing. */
export const HUMAN_PRODUCTS: readonly (keyof IAutoMovieModelProducts)[] = [
  "scene", "anthropometry", "tailorMeasurements", "bodySections", "measure", "bodyMeasure", "skeleton", "jointTable", "kinematics", "control",
  "profile", "humanSegments", "polygon", "humanoid", "humanoidSite", "polygonBind", "polygonModules", "skin", "skinPreparation", "wearer", "wearerSkin",
  "garmentMeasurements", "section", "layers", "fit", "dressed", "appearance", "rig",
];
