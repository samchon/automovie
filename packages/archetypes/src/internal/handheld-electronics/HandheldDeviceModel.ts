import type { IHandheldDeviceKindModels } from "./IHandheldDeviceKindModels";
import type { HandheldDeviceKind } from "./HandheldDeviceKind";

/**
 * Compact camera, tablet configuration and radio battery labels accepted by
 * their own kinds.
 */
export type HandheldDeviceModel = IHandheldDeviceKindModels[HandheldDeviceKind];
