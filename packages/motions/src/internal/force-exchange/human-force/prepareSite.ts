import type { IAutoMovieHumanForceSite } from "@automovie/interface";

/** The tagged site of a force. A region name is the region shorthand. */
export function prepareSite(
  input: IAutoMovieHumanForceSite.Input,
): IAutoMovieHumanForceSite {
  return typeof input === "string" ? { type: "region", region: input } : input;
}
