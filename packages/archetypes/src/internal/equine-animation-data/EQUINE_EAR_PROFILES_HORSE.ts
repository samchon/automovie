import type { IEquineEarProfilesHorse } from "./IEquineEarProfilesHorse";

/**
 * Krebs et al. 2021, Pesquisa Agropecuária Brasileira 56:e02148, Table 1 p4,
 * https://doi.org/10.1590/S1678-3921.pab2021.v56.e02148: Campolina horses, 84
 * males and 131 females, ear length 0.180 and 0.183 m at withers 1.566 and
 * 1.533 m. The table's "ear width" (0.65 m) is not a pinna breadth, so no
 * horse pinna breadth is read.
 */
export const EQUINE_EAR_PROFILES_HORSE: Readonly<IEquineEarProfilesHorse> = {
  males: 84,
  females: 131,
  length: [0.18, 0.183],
  withers: [1.566, 1.533],
};
