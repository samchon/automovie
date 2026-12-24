import type { IAutoMovieExportSource } from "@automovie/interface";

import type { IDeliveryProperty } from "./IDeliveryProperty";

/**
 * Every property a delivery can animate. Sampling, reduction, packing and
 * measuring read the row, so a new property needs a row and its legal range
 * in `prepareDeliveryTrack`.
 *
 * glTF 2.0 section 3.11 for the node paths. KHR_lights_punctual and
 * KHR_animation_pointer for the others.
 */
export const DELIVERY_PROPERTIES: Readonly<Record<IAutoMovieExportSource.IChannel["path"], IDeliveryProperty>> = {
  translation: { metrics: ["position-m"], components: 3, measure: "distance", positive: false, streams: ["translation"] },
  rotation: { metrics: ["angle-rad"], components: 4, measure: "turn", positive: false, streams: ["rotation"] },
  scale: { metrics: ["scale"], components: 3, measure: "component", positive: true, streams: ["scale"] },
  weights: { metrics: ["weight"], components: null, measure: "component", positive: false, streams: ["weights"] },
  yfov: { metrics: ["angle-rad"], components: 1, measure: "component", positive: true, streams: ["perspective/yfov"] },
  color: { metrics: ["linear-rgb"], components: 3, measure: "component", positive: false, streams: ["color"] },
  intensity: { metrics: ["intensity-cd", "illuminance-lux"], components: 1, measure: "component", positive: false, streams: ["intensity"] },
  range: { metrics: ["position-m"], components: 1, measure: "component", positive: true, streams: ["range"] },
  coneAngle: { metrics: ["angle-rad"], components: 1, measure: "component", positive: true,
    streams: ["spot/outerConeAngle", "spot/innerConeAngle"] },
};
