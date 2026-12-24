import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { DELIVERY_AUDIO_DETECTOR } from "../delivery/DELIVERY_AUDIO_DETECTOR";
import { DELIVERY_VIDEO_DETECTORS } from "../delivery/DELIVERY_VIDEO_DETECTORS";
import type { IDeliveryVideoDetector } from "../delivery/IDeliveryVideoDetector";

type Check = AutoMovieHostRender.IDeliveryProfile["checks"][number];

/** A film every present browser and hardware decoder plays. */
const ENCODING: AutoMovieHostRender.IDeliveryProfile["encoding"] = {
  target: "production",
  // Each scene's environment sets its own response, so none is laid over all.
  toneMapping: "none",
  codec: "h264",
  // It halves the colour resolution in both directions, which every hardware
  // H.264 decoder expects.
  pixelFormat: "yuv420p",
  // FFmpeg's H.264 encoding guide calls about 17 or 18 visually lossless.
  crf: 18,
};

/** The deliveries every production can ask for without declaring them. */
export const DELIVERY_PROFILES = {
  /** The film with its sound. */
  film: {
    name: "film",
    suffix: ".mp4",
    folder: "videos",
    background: "scene",
    encoding: ENCODING,
    checks: [
      ...DELIVERY_VIDEO_DETECTORS.map(
        ({ name }: IDeliveryVideoDetector): Check => name,
      ),
      DELIVERY_AUDIO_DETECTOR,
    ],
  },

  /**
   * A layer to composite over another picture, checked by what can judge a
   * transparent one.
   */
  layer: {
    name: "layer",
    suffix: ".mov",
    folder: "transparent",
    background: "transparent",
    encoding: ENCODING,
    checks: [
      ...DELIVERY_VIDEO_DETECTORS.filter(
        ({ opaqueOnly }: IDeliveryVideoDetector): boolean => !opaqueOnly,
      ).map(({ name }: IDeliveryVideoDetector): Check => name),
      DELIVERY_AUDIO_DETECTOR,
    ],
  },
} as const satisfies Readonly<
  Record<string, AutoMovieHostRender.IDeliveryProfile>
>;
