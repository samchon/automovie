import type {
  IAutoMovieDeliveryCrop,
  IAutoMovieSequenceClipKey,
  IAutoMovieVector2,
} from "@automovie/interface";

import { nearestCrop } from "./nearestCrop";

/**
 * The nearest valid key at the same time. A valid key is returned itself.
 *
 * A window without an area is left out, and so is an outline of fewer than three
 * points. The clip then shows its whole picture there.
 */
export function nearestKey(
  key: IAutoMovieSequenceClipKey,
): IAutoMovieSequenceClipKey {
  const { at } = key;
  const weight: number = unit(key.weight);
  const crop: IAutoMovieDeliveryCrop | null | undefined = key.crop &&
    nearestCrop(key.crop);
  const place: IAutoMovieDeliveryCrop | null | undefined = key.place &&
    nearestCrop(key.place);
  const inside: boolean = !key.matte || (key.matte.length > 2 &&
    key.matte.every(({ x, y }): boolean => unit(x) === x && unit(y) === y));
  const matte: readonly IAutoMovieVector2[] | null | undefined = inside
    ? key.matte
    : key.matte!.length > 2
      ? key.matte!.map(
          ({ x, y }): IAutoMovieVector2 => ({ x: unit(x), y: unit(y) }),
        )
      : null;
  return weight === key.weight && crop === key.crop && place === key.place && inside
    ? key
    : {
        at,
        weight,
        ...(crop && { crop }),
        ...(place && { place }),
        ...(matte && { matte }),
      };
}

function unit(value: number): number {
  return Math.min(1, Math.max(0, value));
}
