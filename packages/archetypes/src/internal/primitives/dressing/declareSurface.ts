import type { IAutoMovieDressingSurface } from "@automovie/interface";

/** Declare an explicit neutral wearer surface without moving its vertices or landmarks. */
export function declareSurface(
  input: Omit<IAutoMovieDressingSurface, "type">,
): IAutoMovieDressingSurface {
  return { ...input, type: "surface" };
}
