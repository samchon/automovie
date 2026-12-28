import type {
  IAutoMovieFilmStack,
  IAutoMovieSequenceClipKey,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import { displayTime } from "./displayTime";
import { mixCrop } from "./mixCrop";

/**
 * Read how much of the picture under it a clip covers, and in which part of the film.
 *
 * `window` is null for a clip that lies whole over the whole picture.
 */
export function layerCover(
  { start, weights }: Pick<ILayerSpan, "start" | "weights">,
  time: IRatio,
): { readonly cover: number; readonly window: IAutoMovieFilmStack.IWindow | null } {
  if (weights === null) return { cover: 1, window: null };
  const second: number = displayTime({
    n: time.n * start.d - start.n * time.d,
    d: time.d * start.d,
  });
  let low: number = 0;
  let high: number = weights.length;
  while (low < high) {
    const mid: number = (low + high) >>> 1;
    if (weights[mid]!.at > second) high = mid;
    else low = mid + 1;
  }
  const later: number = low === weights.length ? -1 : low;
  const b: IAutoMovieSequenceClipKey = later === -1
    ? weights.at(-1)!
    : weights[later]!;
  const a: IAutoMovieSequenceClipKey = later > 0 ? weights[later - 1]! : b;
  const share: number = a === b ? 0 : (second - a.at) / (b.at - a.at);
  const cover: number = (1 - share) * a.weight + share * b.weight;
  if (!(a.crop || a.place || a.matte || b.crop || b.place || b.matte))
    return { cover, window: null };
  const points: readonly IAutoMovieVector2[] | undefined = b.matte;
  return {
    cover,
    window: {
      cover,
      crop: mixCrop(a.crop, b.crop, share),
      place: mixCrop(a.place, b.place, share),
      matte: !a.matte
        ? null
        : share === 0 || a.matte === points || a.matte.length !== points?.length
          ? a.matte
          : a.matte.map(
              ({ x, y }, i): IAutoMovieVector2 => ({
                x: (1 - share) * x + share * points[i]!.x,
                y: (1 - share) * y + share * points[i]!.y,
              }),
            ),
    },
  };
}
