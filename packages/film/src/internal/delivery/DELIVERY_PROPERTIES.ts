import type { IAutoMovieExportSource } from "@automovie/interface";

import type { IDeliveryProperty } from "./IDeliveryProperty";

/**
 * Every property that can be observed for a delivery. Sampling, reduction and
 * admission read the row, so a new property needs a row here and one with the
 * writer of each file that can hold it.
 */
export const DELIVERY_PROPERTIES: Readonly<Record<IAutoMovieExportSource.IChannel["path"], IDeliveryProperty>> = {
  translation: { metrics: ["position-m"], measure: "distance", tolerance: 0.001 },
  rotation: { metrics: ["angle-rad"], measure: "turn", tolerance: 0.001 },
  scale: { metrics: ["scale"], measure: "component", tolerance: 0.001 },
  weights: { metrics: ["weight"], measure: "component", tolerance: 0.001 },
  yfov: { metrics: ["angle-rad"], measure: "component", tolerance: 0.001 },
  color: { metrics: ["linear-rgb"], measure: "component", tolerance: 1 / 255 },
  intensity: { metrics: ["intensity-cd", "illuminance-lux"], measure: "component", tolerance: 1 },
  range: { metrics: ["position-m"], measure: "component", tolerance: 0.001 },
  coneAngle: { metrics: ["angle-rad"], measure: "component", tolerance: 0.001 },
};
