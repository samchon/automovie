import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The US musket cartridge, read in the Ordnance Manual's tables.
 */
export const PROJECTILE_CARTRIDGE_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Ordnance Manual for the Use of the Officers of the United States Army, 3rd ed., 1862, p. 270, Cartridges for Small Arms, round ball, musket 1842",
      address: "https://archive.org/details/ordnancemanualfo00unitrich",
      reads: "ball .65 in, 412 grs, powder 110 grs, \"Weight of 10 cartridges\" 13.2 oz, \"Bundles of 10\" 2.6 x 3.1 x 1.35 in, and p. 268, the bundling box's \"length that of the cartridge\"",
    },
    {
      type: "web",
      title: 'Mordecai, Ordnance Manual, 1850, p. 246, the paper rolled on a former "of the same diameter as the ball"',
      address: "https://archive.org/details/ordnancemanualf00mordgoog",
    },
  ],
};
