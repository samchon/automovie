import type { ICamelLimbSegments } from "./ICamelLimbSegments";

/**
 * Mostafa/Khalil 2018 Table3, normal external conformation means in metres; no
 * paired height.
 */
export const CAMEL_LIMB_SEGMENTS: Readonly<ICamelLimbSegments> = {
  fore: [0.3863, 0.5229, 0.2779, 0.1523],
  hind: [0.4534, 0.4683, 0.4192, 0.1337],
};
