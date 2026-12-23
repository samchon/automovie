import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { DELIVERY_AUDIO_DETECTOR } from "../delivery/DELIVERY_AUDIO_DETECTOR";
import { DELIVERY_VIDEO_DETECTORS } from "../delivery/DELIVERY_VIDEO_DETECTORS";
import type { IDeliveryVideoDetector } from "../delivery/IDeliveryVideoDetector";
import { PRODUCTION_RENDER_SPEC } from "./PRODUCTION_RENDER_SPEC";

type Check = AutoMovieHostRender.IDeliveryProfile["checks"][number];

/** The deliveries every production can ask for without declaring them. */
export const DELIVERY_PROFILES = {
  /** The film with its sound. */
  film: {
    name: "film",
    suffix: ".mp4",
    folder: "videos",
    background: "scene",
    encoding: PRODUCTION_RENDER_SPEC,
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
    encoding: PRODUCTION_RENDER_SPEC,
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
