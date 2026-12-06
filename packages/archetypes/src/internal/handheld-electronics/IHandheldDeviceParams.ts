import type { HandheldDeviceKind } from "./HandheldDeviceKind";
import type { IHandheldDeviceKindParams } from "./IHandheldDeviceKindParams";

/** Saved kind and applicable author settings for the selected named producer. */
export type IHandheldDeviceParams = {
  [K in HandheldDeviceKind]: IHandheldDeviceKindParams<K>;
}[HandheldDeviceKind];
