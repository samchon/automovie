import type { IAutoMovieEnvironmentObject } from "@automovie/interface";

/** The model, local rigid frames and support claims of one placed object. */
export function declareEnvironmentModel(
  input: Omit<IAutoMovieEnvironmentObject, "type">,
): IAutoMovieEnvironmentObject {
  return { ...input, type: "object" };
}
