import type { IAutoMovieGarmentSite } from "@automovie/interface";

/** Declare a ledge site without moving or validating its authored place. */
export function declareLedge(
  input: Omit<IAutoMovieGarmentSite.ILedge, "type">,
): IAutoMovieGarmentSite.ILedge {
  return { ...input, type: "ledge" };
}
