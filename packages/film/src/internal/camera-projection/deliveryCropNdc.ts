import type {
  IAutoMovieDeliveryCrop,
} from "@automovie/interface";

import type { IAutoMovieDeliveryCropNdc } from "./IAutoMovieDeliveryCropNdc";

import { resolveDeliveryCrop } from "./resolveDeliveryCrop";

export function deliveryCropNdc(
  crop: IAutoMovieDeliveryCrop | undefined,
): IAutoMovieDeliveryCropNdc {
  const resolved: IAutoMovieDeliveryCrop = resolveDeliveryCrop(crop);
  return {
    left: 2 * resolved.left - 1,
    right: 2 * resolved.right - 1,
    top: 1 - 2 * resolved.top,
    bottom: 1 - 2 * resolved.bottom,
    width: resolved.right - resolved.left,
    height: resolved.bottom - resolved.top,
    whole:
      resolved.left === 0 &&
      resolved.top === 0 &&
      resolved.right === 1 &&
      resolved.bottom === 1,
  };
}
