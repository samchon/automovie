import type { IAutoMovieVector3 } from "@automovie/interface";

/** Fold into fresh columns owned by the current read. */
export type IFold = (columns: IAutoMovieVector3[]) => IAutoMovieVector3[];
