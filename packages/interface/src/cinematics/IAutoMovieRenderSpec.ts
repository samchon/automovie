import type { AutoMovieToneMapping } from "./AutoMovieToneMapping";
import type { IAutoMovieDeliveryFormat } from "./IAutoMovieDeliveryFormat";
import type { IAutoMovieRenderFrameFormat } from "./IAutoMovieRenderFrameFormat";

/**
 * Render parameters for turning a shot or sequence into frames and video. Kept
 * separate from the shot so the same shot renders at a draft 12 fps or a final
 * 30 or 60 fps without editing the content.
 *
 * The pipeline: `N = round(duration * frameFormat.fps)` frames, sampled at `t =
 * i / frameFormat.fps` (rational, not accumulated, for determinism), each
 * rendered headless to an sRGB image, then encoded as `delivery` states, or
 * without one by `ffmpeg -framerate fps
 * -c:v libx264 -pix_fmt yuv420p -crf crf -bf 0 -vf scale=w=width:h=height:
 * out_color_matrix=bt709:out_range=full -color_primaries bt709 -color_trc
 * iec61966-2-1 -colorspace bt709 -color_range pc -r fps -movflags +faststart`:
 * BT.709 full-range samples tagged as such, with no B-frames. The encoder never
 * tone maps; the curve is a renderer setting applied before capture.
 */
export interface IAutoMovieRenderSpec {
  /** Id of the shot or sequence to render. */
  target: string;

  /**
   * Shared output clock and pixel geometry. Take the caption and pose-keypoint
   * plans' `fps`, aspect and crop from this same object so every companion is
   * sampled against the render it describes.
   */
  frameFormat: IAutoMovieRenderFrameFormat;

  /**
   * Tone mapping applied before the sRGB encode: `none` for the stylized toon
   * path, or a photographic curve, `acesFilmic`, `agx` or `neutral` (see
   * {@link AutoMovieToneMapping}).
   *
   * This is the delivery default, and a scene overrides it. A scene's optional
   * `environment` owns the photographic response of that scene (its image
   * lighting, exposure and curve), and one render spec covers a whole sequence
   * of scenes, so a spec-level curve forced onto every shot would flatten a
   * night interior and a noon exterior into one response. A scene that declares
   * no environment keeps this value.
   *
   * Structural passes (depth, normal, mask, outline) ignore both. Their pixels
   * are geometric facts, so tone mapping and exposure are bypassed there.
   */
  toneMapping: AutoMovieToneMapping;

  /**
   * How the film is encoded. Absent, it is the H.264 film the next three fields
   * describe; present, it holds every encoding setting and they are not read.
   */
  delivery?: IAutoMovieDeliveryFormat;

  /** Video codec without a `delivery`: `h264` through libx264. */
  codec: "h264";

  /** Pixel format without a `delivery`: `yuv420p`. */
  pixelFormat: "yuv420p";

  /**
   * The libx264 CRF quality factor, passed to ffmpeg unchecked. The caller
   * supplies a supported encoder value; this field alone does not certify
   * perceptual quality or repeatable encoded bytes across encoder versions.
   */
  crf: number;
}
