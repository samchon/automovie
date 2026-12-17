import type {
  IAutoMovieResolveInput,
  IAutoMovieResolveOutput,
} from "@automovie/interface";

import { prepareResolveFrame } from "./prepareResolveFrame";

/**
 * Resolve a scene frame from its staged nodes, clips, profiles, limits and
 * drivers.
 *
 * Sample track values, bind profile references, evaluate value drivers and
 * apply channel limits before composing world matrices. Profile limits and
 * drivers precede direct inputs. World drivers then update matrices. A later
 * failure can follow earlier matrix writes.
 */
export function resolveFrame(
  input: IAutoMovieResolveInput,
): IAutoMovieResolveOutput {
  return prepareResolveFrame(input)(input.seconds);
}
