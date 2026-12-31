import type { IAutoMovieGarmentSite } from "@automovie/interface";

/** Declare a socket site with its authored mouth and depth unchanged. */
export function declareSocket(
  input: Omit<IAutoMovieGarmentSite.ISocket, "type">,
): IAutoMovieGarmentSite.ISocket {
  return { ...input, type: "socket" };
}
