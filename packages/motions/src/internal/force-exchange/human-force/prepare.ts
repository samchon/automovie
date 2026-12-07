import type {
  IAutoMovieHumanForceSite,
  IAutoMovieMotionHumanForce,
} from "@automovie/interface";

import { prepareSite as humanForcePrepareSite } from "./prepareSite";
import { prepareValue } from "./prepareValue";

/**
 * A force with its site and sustained value under their tags.
 */
export function prepare(
  input: IAutoMovieMotionHumanForce.IInput,
): IAutoMovieMotionHumanForce {
  const at: IAutoMovieHumanForceSite = humanForcePrepareSite(input.at);
  if (input.kind === "impulse") return { ...input, at };
  return { ...input, at, force: prepareValue(input) };
}
