import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { AutoMovieArchetypeFrame as Local } from "../../templates/AutoMovieArchetypeFrame";

/** Stationary members on the ports of a load-bearing frame. */
export function declareFramePart(input: Local.IInput): IAutoMoviePartAssembly {
  return mountParts(input.base, input.body, input.members, input.publish ?? {});
}
