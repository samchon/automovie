import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { mountParts } from "./mountParts";
import type { AutoMovieArchetypeBundle as Local } from "../../templates/AutoMovieArchetypeBundle";

/** One repeated unit at keyed places on a binding, a string or a stack. */
export function declareBundlePart(input: Local.IInput): IAutoMoviePartAssembly {
  const unit = { ...input.unit, at: { copies: input.places } };
  return mountParts(input.base, input.body, { unit }, input.publish ?? {});
}
