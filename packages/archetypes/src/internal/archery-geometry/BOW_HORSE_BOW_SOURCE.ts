import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Two Korean traditional horse bows, read at a dealer that states the maker's
 * figures.
 */
export const BOW_HORSE_BOW_SOURCE: IAutoMovieModelSource = {
  type: "several",
  sources: [
    {
      type: "web",
      title: "Freddie Warrior KTB 53 in",
      address: "https://www.bogentandler.at/en/freddie-warrior-ktb-53",
      reads: '"Brace height: 5.5 to 6" (14 to 15 cm)", "Mass weight: 330 g", "Draw weight: 15 to 60 lbs in 5 lb steps, measured at 31" of draw"',
    },
    {
      type: "web",
      title: "Freddie Zenith KTB 48 in",
      address: "https://www.bogentandler.at/en/freddie-zenith-ktb-48",
      reads: "brace 14 to 15 cm, 315 g, drawn at 31 in",
    },
  ],
};
