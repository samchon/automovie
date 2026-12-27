import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";

/** Human captures and scene findings can collect failure descriptions in region order on the same draw. */
export type UpdateDressing = (
  ...args: [...Parameters<IAutoMovieGarmentStretchFit["update"]>, descriptions?: string[]]
) => IAutoMovieGarmentStretchFit.IReport;
