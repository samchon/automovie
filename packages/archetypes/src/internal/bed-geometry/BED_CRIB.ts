import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The crib regulation read.
 */
export const BED_CRIB: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "16 CFR 1508.3 and 1508.4",
      address: "https://chanrobles.com/usa/uslaws/cfr/title16/16-2.0.1.3.58.php",
      reads: "interior 28 +/- 5/8 in by 52 3/8 +/- 5/8 in, the rail at its highest at least 26 in above the mattress support at its lowest, components at most 2 3/8 in apart",
    },
    {
      type: "web",
      title: "CPSC, Full-Size Baby Cribs",
      address: "https://www.cpsc.gov/FAQ/Full-Size-Baby-Cribs",
      reads: "the mattress at most 6 in thick",
    },
  ],
};
