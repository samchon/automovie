import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionSource } from "../../../geometry/loft/IAutoMovieLoftSectionSource";
import type {
  IAutoMovieLoftSectionSourceBinding,
} from "../../../geometry/loft/IAutoMovieLoftSectionSourceBinding";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { endpoint } from "./endpoint";
import { find } from "./find";
import { fits } from "./fits";

/**
 * Validate a layer span's section endpoints.
 *
 * Returns the chain's native source, or `null` without one.
 */
export function validate(
  chain: IAutoMovieLoftChain,
  lo: number,
  hi: number,
): IAutoMovieResult<IAutoMovieLoftSectionSource.ISource | null, IAutoMovieGeometryError, null> {
  const source: IAutoMovieLoftSectionSource.ISource | undefined =
    chain.nativeSource;
  for (let side: number = 0; side < 2; ++side) {
    const index: number = side === 0 ? lo : hi;
    const layer = chain.layers[index];
    if (layer === undefined)
      return refuseGeometry("surface", `Chain ${chain.name} has no layer at index ${index}.`, {
        path: "$input.layers",
        value: index,
      });
    const bound = endpoint(layer, 2 * chain.order);
    if (!bound.success) return bound;
  }
  if (source === undefined) return { success: true, value: null };
  if (chain.basis !== "spline" || chain.rule !== "polar")
    return refuseGeometry(
      "surface",
      `The present native source of ${chain.name} has a changed basis/rule.`,
      { path: "$input.nativeSource", value: chain.name },
    );
  for (let side: number = 0; side < 2; ++side) {
    const index: number = side === 0 ? lo : hi;
    const layer: IAutoMovieLoftChain.ILayer = chain.layers[index]!;
    if (layer.sectionSource !== undefined) continue;
    // Unclipped layers usually retain their original indices. Preserve
    // lower-bound selection when clipping shifts a row or stations repeat.
    const aligned: IAutoMovieLoftSectionSourceBinding | undefined = source.rows[index];
    const binding: IAutoMovieLoftSectionSourceBinding | null =
      aligned?.station === layer.y &&
      (index === 0 || source.rows[index - 1]!.station < layer.y)
        ? aligned
        : find(source.rows, layer.y);
    if (binding === null || !fits(layer, binding, 2 * chain.order))
      return refuseGeometry(
        "surface",
        `Native compatibility rows of ${chain.name} at ${layer.y} were rewritten without re-expressing their source.`,
        { path: `$input.layers[${index}]`, value: layer.y },
      );
  }
  return { success: true, value: source };
}
