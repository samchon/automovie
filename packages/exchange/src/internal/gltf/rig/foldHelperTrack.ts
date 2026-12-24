import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieNodeChannel,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";

import { moveTranslationValues } from "./moveTranslationValues";
import { turnRotationValues } from "./turnRotationValues";

/**
 * Composes static helpers onto the keys of one node, as onto its rest.
 *
 * Each step is the one that `composeLocalTransform` takes for that part, so a key
 * that equals the node's own rest equals the folded rest afterwards. All three are
 * linear in the stored key, which keeps cubic-spline tangents right. Morph weights
 * have no place in space and stay.
 *
 * @param helpers Helpers above the node, nearest first.
 */
export function foldHelperTrack(
  track: IAutoMovieTrack,
  path: IAutoMovieNodeChannel["path"],
  helpers: readonly IAutoMovieTransform[],
): number[] {
  let values: number[] = [...track.values];
  for (const helper of helpers)
    if (path === "rotation")
      values = turnRotationValues(
        values,
        helper.rotation,
        AutoMovieGeometryQuaternion.identity(),
      );
    else if (path === "translation")
      values = moveTranslationValues(
        { values, interpolation: track.interpolation },
        helper,
      );
    else if (path === "scale") {
      const { x, y, z }: IAutoMovieTransform["scale"] = helper.scale;
      const factors: number[] = [x, y, z];
      values = values.map(
        (value: number, at: number): number => value * factors[at % 3]!,
      );
    }
  return values;
}
