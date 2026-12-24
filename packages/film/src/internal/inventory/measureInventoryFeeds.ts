import {
  AutoMovieGeometryFilmPassOperations,
  AutoMovieGeometryRenderTextureOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieConstraintError,
  IAutoMovieModel,
  IAutoMovieRenderSubject,
} from "@automovie/interface";

import { FEED_BYTES_PER_PIXEL } from "./FEED_BYTES_PER_PIXEL";
import type { IFeedResult } from "./IFeedResult";
import type { IRenderTargetAllocation } from "./IRenderTargetAllocation";
import { inventoryError } from "./inventoryError";
import { measureFilmPassTargets } from "./measureFilmPassTargets";

// Every feed key owns its resident targets. Only the largest set of simultaneous
// layers on each track contributes scene passes to the frame bound.
export function measureInventoryFeeds(
  subject: IAutoMovieRenderSubject, models: ReadonlyMap<string, IAutoMovieModel>, errors: IAutoMovieConstraintError[],
): IFeedResult {
  const result: IFeedResult = { tracks: [], targets: 0, bytes: 0, passes: 0 };
  if (!subject.surfaceGraphics?.length) return result;
  const nodes: Map<string, string> = new Map();
  for (const node of subject.scene.nodes) nodes.set(node.id, node.model);
  tracks: for (const [i, track] of subject.surfaceGraphics.entries()) {
    let targets: number = 0;
    let bytes: number = 0;
    let passes: number = 0;
    const path: string = `$input.subject.surfaceGraphics[${i}]`;
    const id: string | undefined = nodes.get(track.node);
    const face: IAutoMovieAffordance | undefined = id === undefined
      ? undefined
      : models.get(id)?.affordances?.find(
          (entry): boolean => entry.id === track.surface,
        );
    for (const [j, key] of track.keys.entries()) {
      let simultaneous: number = 0;
      for (const [k, layer] of key.graphic.layers.entries()) {
        if (layer.kind !== "feed") continue;
        if (face?.kind !== "surface" || face.width === undefined || face.depth === undefined ||
          face.width <= 0 || face.depth <= 0) {
          errors.push(
            inventoryError(
              path + ".surface",
              track.surface,
              "The feed needs a sized surface.",
              "coverage",
            ),
          );
          continue tracks;
        }
        const width: number = AutoMovieGeometryRenderTextureOperations.surfaceFeedWidth(
          layer,
          face.width,
          face.depth,
        );
        if (!Number.isSafeInteger(layer.pixels) || layer.pixels <= 0 || !Number.isSafeInteger(width) || width <= 0 ||
          layer.width <= 0 || layer.height <= 0) {
          errors.push(
            inventoryError(
              path + `.keys[${j}].graphic.layers[${k}]`,
              layer.pixels,
              "The feed needs a positive, addressable raster.",
            ),
          );
          continue;
        }
        ++simultaneous;
        ++targets;
        bytes += width * layer.pixels * FEED_BYTES_PER_PIXEL;
        if (!subject.film) continue;
        const stage: IRenderTargetAllocation = measureFilmPassTargets([
          ...AutoMovieGeometryFilmPassOperations.planFilmResponseTargets(width, layer.pixels,
            AutoMovieGeometryFilmPassOperations.filmGlareKernels(subject.film.optics.glare)),
          ...(subject.scene.media?.length ? [AutoMovieGeometryFilmPassOperations.planFilmMediumTarget(width, layer.pixels)] : []),
        ]);
        targets += stage.targets;
        bytes += stage.bytes;
      }
      passes = Math.max(passes, simultaneous);
    }
    if (!passes) continue;
    result.tracks.push({
      owner: `surface-graphic:${track.node}/${track.surface}`,
      targets,
      bytes,
      passes,
    });
    result.targets += targets;
    result.bytes += bytes;
    result.passes += passes;
  }
  return result;
}
