import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * The Udden-Wentworth size classes, read in a university textbook.
 */
export const ROCK_WENTWORTH: IAutoMovieModelSource = {
  type: "web",
  title: "Udden-Wentworth grain-size scale",
  address: "https://opentextbc.ca/physicalgeology2ed/chapter/6-1-clastic-sedimentary-rocks/",
  reads: "cobble 64 to 256 mm, boulder 256 mm and up, its small to medium classes 256 to 1024 mm; Earle, Physical Geology 2nd ed., BCcampus, 6.1",
};
