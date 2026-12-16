import type { IAutoMovieMotionLeggedTimingBinding } from "@automovie/interface";

import type { ILeggedTimingGeneration } from "./ILeggedTimingGeneration";
import { compileLeggedTransport } from "./compileLeggedTransport";
import { sameLeggedBinding } from "./sameLeggedBinding";

/**
 * Prepare one reached timing slot. Its owner supplies the last accepted
 * generation for this occurrence and commits only after all requests succeed.
 */
export function prepareLeggedTransportBinding(
  binding: IAutoMovieMotionLeggedTimingBinding,
  previous?: ILeggedTimingGeneration,
): ILeggedTimingGeneration {
  if (previous !== undefined && sameLeggedBinding(previous.binding, binding))
    return previous;
  return { binding, reader: compileLeggedTransport(binding.value) };
}
