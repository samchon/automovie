import type { HandheldDeviceKind } from "./HandheldDeviceKind";
import type { IHandheldDeviceKindModels } from "./IHandheldDeviceKindModels";

/**
 * Compact camera, tablet configuration and radio battery labels accepted by
 * their own kinds.
 */
export type HandheldDeviceModel = IHandheldDeviceKindModels[HandheldDeviceKind];
