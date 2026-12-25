import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The bar grille read.
 */
export const CELL_FRONT_GRILLE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "American Jail Products, security doors and wall systems",
      address: "http://www.americanjailproducts.com/security-doors---wall-systems.html",
      reads: 'grate walls of "7/8 inch diameter double ribbed round bars spaced 4 inches on center" with "horizontal intermediate interlocking flat bars spaced 12 inches on center"',
    },
    {
      type: "web",
      title: "20 Ill. Adm. Code 720.160(b)(3)(B)",
      address: "https://www.law.cornell.edu/regulations/illinois/Ill-Admin-Code-tit-20-SS-720.160",
      reads: "bars no less than 7/8 inch with at most 5 inches clear between them",
    },
  ],
};
