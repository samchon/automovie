import type { IAutoMovieExportSource } from "@automovie/interface";

import type { IDeliveryStreams } from "./IDeliveryStreams";

/**
 * Where a glTF file holds each animated property. A new property needs a row
 * and its legal range in `prepareDeliveryTrack`.
 *
 * glTF 2.0 section 3.11 for the node paths. KHR_lights_punctual and
 * KHR_animation_pointer for the others.
 */
export const DELIVERY_STREAMS: Readonly<Record<IAutoMovieExportSource.IChannel["path"], IDeliveryStreams>> = {
  translation: { components: 3, positive: false, streams: ["translation"] },
  rotation: { components: 4, positive: false, streams: ["rotation"] },
  scale: { components: 3, positive: true, streams: ["scale"] },
  weights: { components: null, positive: false, streams: ["weights"] },
  yfov: { components: 1, positive: true, streams: ["perspective/yfov"] },
  color: { components: 3, positive: false, streams: ["color"] },
  intensity: { components: 1, positive: false, streams: ["intensity"] },
  range: { components: 1, positive: true, streams: ["range"] },
  coneAngle: { components: 1, positive: true, streams: ["spot/outerConeAngle", "spot/innerConeAngle"] },
};
