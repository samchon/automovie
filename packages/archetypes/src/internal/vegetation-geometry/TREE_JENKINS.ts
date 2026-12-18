import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

/**
 * Jenkins, Chojnacky, Heath and Birdsey 2003, Forest Science 49(1):12-35
 * (https://ftp.forest.sr.unh.edu/Ollinger/PapersforFranklin/Jenkins%20et%20al.%202003%20National%20Biomass%20Estimators.pdf):
 * Table 4 (p. 20), ln of total aboveground dry biomass in kg is b0 + b1
 * ln(dbh in cm), for the hard maple/oak/hickory/beech group, which Table 1
 * (p. 16) gives Quercus alba, and the Douglas-fir group, which Table 3 (p.
 * 18) gives Pseudotsuga menziesii; Table 6 (p. 24), the hardwood and softwood
 * stem wood and bark ratios.
 */
export const TREE_JENKINS: Readonly<
  Record<AutoMovieArchetypeTree.Kind, AutoMovieArchetypeTree.IEquation>
> = {
  whiteOak: {
    b0: -2.0127,
    b1: 2.4342,
    stemWood: [-0.3065, -5.424],
    stemBark: [-2.0129, -1.6805],
  },
  douglasFir: {
    b0: -2.2304,
    b1: 2.4435,
    stemWood: [-0.3737, -1.8055],
    stemBark: [-2.098, -1.1432],
  },
};
