import { CATALOG_FILES } from "./CATALOG_FILES";

/** Scene sources without the review catalog's cases. */
export const SCENE_FILES: readonly string[] = [
  "src/composition/scenes/**/*.ts",
  `!${CATALOG_FILES.cases}`,
];
