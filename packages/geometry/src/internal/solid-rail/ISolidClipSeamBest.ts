import type { IAutoMovieSolidCycle } from "@automovie/interface";

/** The shared boundary segment nearest a rail end, and its distance. */
export interface ISolidClipSeamBest {
  a: [number, number];
  b: [number, number];
  neighbour: IAutoMovieSolidCycle.INeighbour;
  distance: number;
}
