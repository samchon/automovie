import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewSection,
} from "@automovie/interface";

/** Head mass section at a station, with its frame and four extents. */
export interface IHumanHeadMassPartSectionAtResult {
  section: IAutoMovieViewSection.ISection;
  frame: IAutoMovieLoftSectionFrame;
  extents: [number, number, number, number];
}
