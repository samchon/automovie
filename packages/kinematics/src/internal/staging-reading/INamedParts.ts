import type { IAutoMovieResolvedStatement } from "@automovie/interface";

/** Everything that a statement names, as numbers in the order of its fields. */
export interface INamedParts extends Pick<
  IAutoMovieResolvedStatement,
  "frames" | "bodies" | "sets" | "statements" | "moments" | "coordinates"
> {}
