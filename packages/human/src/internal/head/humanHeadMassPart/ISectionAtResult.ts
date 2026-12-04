import type { IAutoMovieLoftSectionFrame, IAutoMovieViewSection } from "@automovie/interface";

export interface ISectionAtResult {
  section: IAutoMovieViewSection.ISection;
  frame: IAutoMovieLoftSectionFrame;
  extents: [number, number, number, number];
}
