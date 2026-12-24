import type {
  IAutoMovieResolveInput,
  IAutoMovieResolveOutput,
} from "@automovie/interface";

import { bindScene } from "./bindScene";

/** A single evaluation has no persistent driver state to protect from mutations. */
export function resolveFrame(
  { seconds, ...input }: IAutoMovieResolveInput,
): IAutoMovieResolveOutput {
  if (!Number.isFinite(seconds))
    throw new RangeError("Expected a finite scene time.");
  return bindScene(input, false)(seconds);
}
