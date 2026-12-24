import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";
import type { Pole } from "./Pole";
import { binding } from "./binding";
import { check } from "./check";

/**
 * Copy a chain with a retained cap source on each pole.
 *
 * A chain without a native source is returned unchanged. The retained sources
 * are checked once here, and later readers trust them.
 */
export function retain(
  chain: IAutoMovieLoftChain,
  axis: IAutoMovieViewPart["axis"],
): IAutoMovieResult<IAutoMovieLoftChain, IAutoMovieGeometryError, null> {
  if (chain.nativeSource === undefined) return { success: true, value: chain };
  const copy: IAutoMovieLoftChain = { ...chain };
  let serialized: string | undefined;
  for (const key of ["pole", "opposite"] as const) {
    const pole: Pole | undefined = chain[key];
    if (pole === undefined) continue;
    serialized ??= JSON.stringify(chain.nativeSource.data);
    const index: number = pole.end === "bottom" ? 0 : chain.layers.length - 1;
    const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
    const station: number =
      chain.nativeSource.data.domain[pole.end === "bottom" ? 0 : 1];
    copy[key] = {
      ...pole,
      source: {
        station,
        adjacent: layer.y,
        axis,
        point: [...pole.point],
        boundary: binding(layer),
        scalar: serialized,
      },
    };
  }
  // The one full check: every reader after this trusts the retained source.
  for (const key of ["pole", "opposite"] as const) {
    const pole: Pole | undefined = copy[key];
    if (pole?.source !== undefined) {
      const admitted = check(copy, pole, serialized);
      if (!admitted.success) return admitted;
    }
  }
  return { success: true, value: copy };
}
