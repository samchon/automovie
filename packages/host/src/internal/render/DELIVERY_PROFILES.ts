import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { PRODUCTION_RENDER_SPEC } from "./PRODUCTION_RENDER_SPEC";

/** The deliveries every production can ask for without declaring them. */
export const DELIVERY_PROFILES = {
  /** The film with its sound. */
  film: {
    name: "film",
    suffix: ".mp4",
    folder: "videos",
    background: "scene",
    encoding: PRODUCTION_RENDER_SPEC,
    checks: ["black", "frozen", "silence"],
  },

  /**
   * A layer to composite over another picture. It has no black check, because
   * the decoder reads a transparent frame as black.
   */
  layer: {
    name: "layer",
    suffix: ".mov",
    folder: "transparent",
    background: "transparent",
    encoding: PRODUCTION_RENDER_SPEC,
    checks: ["frozen", "silence"],
  },
} as const satisfies Readonly<
  Record<string, AutoMovieHostRender.IDeliveryProfile>
>;
