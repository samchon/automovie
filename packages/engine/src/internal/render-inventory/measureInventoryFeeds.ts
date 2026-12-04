import { readTextureFormatBytes } from "./readTextureFormatBytes";
import { renderDepthTexelBytes } from "./renderDepthTexelBytes";
import type { AutoMovieEngineRenderMeasureTypes } from "../../render/AutoMovieEngineRenderMeasureTypes";
import { AutoMovieEngineRenderTexture } from "../../render/AutoMovieEngineRenderTexture";
import { measureFilmResponseTargets } from "./measureFilmResponseTargets";
import { renderHalfFloatTexelBytes } from "./renderHalfFloatTexelBytes";
import type { IAutoMovieAffordance, IAutoMovieModel, IAutoMovieRenderSubject, IAutoMovieSceneNode, IAutoMovieSurfaceGraphicLayer, IAutoMovieSurfaceGraphicLayerFeed, IAutoMovieSurfaceGraphicTrack } from "@automovie/interface";

/**
 * Measure the render targets and passes a subject's surface-graphic feed
 * layers commit the renderer to, as `prepareSurfaceGraphics` builds them.
 *
 * Every feed layer of every key owns one render target for the whole shot,
 * `pixels` high and {@link surfaceFeedWidth} wide, the rule `render` allocates
 * by, so each is one texture allocation of {@link FEED_BYTES_PER_PIXEL} bytes
 * per pixel. A shown feed redraws the scene once into its target, so a frame
 * can add as many scene passes as the feed layers shown at once: one key per
 * track is in force, so the bound is the largest feed count of any key,
 * summed over the tracks.
 *
 * A directly rendered film, `subject.film`, draws each feed through its
 * optics on a film response stage of the feed's own, so every feed layer also
 * holds that stage's targets at its raster,
 * {@link measureFilmResponseTargets}, and, when the scene carries a medium,
 * the stage's half-float march target.
 *
 * The face size is the `surface` affordance the track names on the model its
 * node stages; it throws, naming the track, when that cannot be resolved.
 *
 * @param subject The subject whose surface graphics are measured.
 * @returns One row per track with feeds, in track order, and the totals.
 */
export function measureInventoryFeeds(
  subject: IAutoMovieRenderSubject,
): AutoMovieEngineRenderMeasureTypes.IFeedResult {
  const nodes: Map<string, IAutoMovieSceneNode> = new Map(
    subject.scene.nodes.map(
      (node: IAutoMovieSceneNode): [string, IAutoMovieSceneNode] => [
        node.id,
        node,
      ],
    ),
  );
  const models: Map<string, IAutoMovieModel> = new Map(
    subject.models.map(
      (model: IAutoMovieModel): [string, IAutoMovieModel] => [model.id, model],
    ),
  );
  const tracks: AutoMovieEngineRenderMeasureTypes.IFeedTrack[] = [];
  for (const track of subject.surfaceGraphics ?? []) {
    const feeds: IAutoMovieSurfaceGraphicLayerFeed[][] = track.keys.map(
      (
        key: IAutoMovieSurfaceGraphicTrack["keys"][number],
      ): IAutoMovieSurfaceGraphicLayerFeed[] =>
        key.graphic.layers.flatMap(
          (
            layer: IAutoMovieSurfaceGraphicLayer,
          ): IAutoMovieSurfaceGraphicLayerFeed[] =>
            layer.kind === "feed" ? [layer] : [],
        ),
    );
    if (
      feeds.every(
        (layers: IAutoMovieSurfaceGraphicLayerFeed[]): boolean =>
          layers.length === 0,
      )
    )
      continue;

    const owner: string = `surface-graphic:${track.node}/${track.surface}`;
    const model: IAutoMovieModel | undefined = models.get(
      nodes.get(track.node)?.model ?? "",
    );
    const face: IAutoMovieAffordance | undefined = model?.affordances?.find(
      (entry: IAutoMovieAffordance): boolean => entry.id === track.surface,
    );
    const faceWidth: number | undefined = face?.width;
    const faceDepth: number | undefined = face?.depth;
    if (
      faceWidth === undefined ||
      faceDepth === undefined ||
      faceWidth <= 0 ||
      faceDepth <= 0
    )
      throw new Error(
        `render inventory cannot measure ${owner}: its node's model has no sized "${track.surface}" surface`,
      );
    let bytes: number = 0;
    let targets: number = 0;
    for (const layer of feeds.flat()) {
      const width: number = AutoMovieEngineRenderTexture.autoMovieSurfaceFeedWidth(
        layer,
        faceWidth,
        faceDepth,
      );
      bytes += width * layer.pixels * FEED_BYTES_PER_PIXEL;
      targets += 1;
      if (subject.film === undefined) continue;

      // The feed's own response stage, and its march of a scene medium.
      const stage: IMeasureRenderFeedsStage = measureFilmResponseTargets(
        width,
        layer.pixels,
      );
      targets += stage.targets;
      bytes += stage.bytes;
      if ((subject.scene.medium ?? null) !== null) {
        targets += 1;
        bytes += width * layer.pixels * renderHalfFloatTexelBytes;
      }
    }
    tracks.push({
      owner,
      targets,
      bytes,
      passes: Math.max(
        ...feeds.map(
          (layers: IAutoMovieSurfaceGraphicLayerFeed[]): number =>
            layers.length,
        ),
      ),
    });
  }
  return {
    tracks,
    targets: tracks.reduce(
      (
        sum: number,
        track: AutoMovieEngineRenderMeasureTypes.IFeedTrack,
      ): number => sum + track.targets,
      0,
    ),
    bytes: tracks.reduce(
      (
        sum: number,
        track: AutoMovieEngineRenderMeasureTypes.IFeedTrack,
      ): number => sum + track.bytes,
      0,
    ),
    passes: tracks.reduce(
      (
        sum: number,
        track: AutoMovieEngineRenderMeasureTypes.IFeedTrack,
      ): number => sum + track.passes,
      0,
    ),
  };
}

/**
 * Bytes one feed render-target pixel holds: four for its RGBA8 colour texture
 * and four for the 24-bit depth renderbuffer three.js gives a
 * `WebGLRenderTarget` by default, stored in a 32-bit word.
 */
const FEED_BYTES_PER_PIXEL: number = readTextureFormatBytes("rgba8")! + renderDepthTexelBytes;

interface IMeasureRenderFeedsStage {
  targets: number;
  bytes: number;
}
