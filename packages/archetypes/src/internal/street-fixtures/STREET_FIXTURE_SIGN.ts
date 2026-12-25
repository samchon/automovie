import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The sign mounting and sizes read.
 */
export const STREET_FIXTURE_SIGN: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "2009 MUTCD 2A.18",
      address: "https://mutcd.fhwa.dot.gov/htm/2009/part2/part2a.htm",
      reads: "the sign's bottom 7 ft above the ground in business, commercial or residential areas",
    },
    {
      type: "web",
      title: "2009 MUTCD Table 2B-1",
      address: "https://mutcd.fhwa.dot.gov/htm/2009/part2/part2b.htm",
      reads: "STOP R1-1 30 x 30 in on single-lane and 36 x 36 in on multi-lane conventional roads",
    },
  ],
};
