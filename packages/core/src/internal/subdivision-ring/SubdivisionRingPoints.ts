import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

export type SubdivisionRingPoints = Pick<
  IAutoMovieSubdivisionRing,
  "centre" | "edges" | "diagonals"
>;
