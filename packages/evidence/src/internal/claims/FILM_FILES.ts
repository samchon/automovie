import { CATALOG_FILES } from "./CATALOG_FILES";

/** Film sources without the review catalog's film. */
export const FILM_FILES: readonly string[] = [
  "src/composition/films/**/*.ts",
  `!${CATALOG_FILES.film}`,
];
