import type { IAutoMovieHumanForceSite } from "@automovie/interface";

/**
 * The tagged site of a force. A region name is the region shorthand and an
 * untagged bone point predates the tag.
 */
export function prepareSite(
  input: IAutoMovieHumanForceSite.Input,
): IAutoMovieHumanForceSite {
  if (typeof input === "string") return { type: "region", region: input };
  if (input.type !== undefined) return input;
  return { type: "bone", bone: input.bone, point: input.point };
}
